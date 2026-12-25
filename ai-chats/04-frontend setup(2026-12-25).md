# Build Company Search (3)

> Conversation link : https://chatgpt.com/c/6b2b8f69-1e30-83ee-9064-31e0996efac4
> Model : GPT 6 mini
> Created : Dec 23, 2026, 2:37 PM
> Updated : Dec 24, 2026, 12:51 PM
> Messages : 39

## You

next

## You

anything related to database must implemented by python

## ChatGPT

Absolutely. **Every database-related operation in FileSure will be implemented through Python.** We won't manually execute SQL in the Neon dashboard.

That means:

- Creating tables, extensions and indexes → Python scripts.
- Database migrations → Python scripts.
- Importing CSV/Excel data → Python.
- Searching and filtering companies → FastAPI + Python (`psycopg` executes the SQL).
- Checking database health and records → Python scripts.

We can still write SQL queries, but they will be executed by Python code.

## Next step: Define the search response

Before implementing the database search, let's define exactly what the backend should return to React.

Create `app/schemas/search.py`:

<CodeBlock language="python" editable>
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict

class CompanySearchItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    company_number: str
    name: str
    old_name: str | None
    state: str
    incorporated: date
    status: str
    paid_up_capital_inr: Decimal | None

    match_type: Literal[
        "Exact CIN",
        "Exact current name",
        "Exact previous name",
        "Similar match",
    ]

class CompanySearchResponse(BaseModel):
    items: list[CompanySearchItem]

    total: int
    page: int
    limit: int
    total_pages: int
    has_next: bool
    has_previous: bool
</CodeBlock>

### Why do we need these schemas?

Suppose someone searches for `Aarohan Agro`.

The backend might return multiple companies with similar names. Each result includes its CIN, state, incorporation date and match type, so users can distinguish between them.

The pagination fields tell the frontend whether more results are available.

**Next, we'll implement `app/services/company_search.py`.** This Python service will connect to Neon and implement the matching priority:

1. Exact CIN
2. Exact current company name
3. Exact previous company name
4. Fuzzy matching using PostgreSQL `pg_trgm`

We'll keep all database access inside Python.

## You

next

## ChatGPT

## Step 2: Implement the company search service

Create:

`app/services/company_search.py`

This service will receive the search query and filters, execute the search against Neon PostgreSQL through Python, and return paginated results.

We'll use `psycopg` with `dict_row` so each database record is returned as a dictionary.

### 1. Add the search implementation

<CodeBlock language="python" editable>
import re
import math

from psycopg import connect
from psycopg.rows import dict_row

from settings.config import settings

def normalize_query(query: str) -> str:
    """Remove spaces and punctuation for exact comparisons."""
    return re.sub(r"[^a-z0-9]", "", query.lower())

SEARCH_CTE = """
WITH input AS (
    SELECT
        %s::text AS search_query,
        %s::text AS normalized_query,
        %s::text AS state_filter,
        %s::text AS status_filter
),
matched AS (
    SELECT
        c.company_number,
        c.name,
        c.old_name,
        c.state,
        c.incorporated,
        c.status,
        c.paid_up_capital_inr,

        CASE
            WHEN regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 1

            WHEN regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 2

            WHEN regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 3

            ELSE 4
        END AS match_priority,

        GREATEST(
            similarity(c.company_number, i.normalized_query),
            word_similarity(i.search_query, c.name),
            word_similarity(
                i.search_query,
                coalesce(c.old_name, '')
            )
        ) AS relevance,

        CASE
            WHEN regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact CIN'

            WHEN regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact current name'

            WHEN regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact previous name'

            ELSE 'Similar match'
        END AS match_type

    FROM companies AS c
    CROSS JOIN input AS i

    WHERE
        (i.state_filter IS NULL
            OR lower(c.state) = lower(i.state_filter))

        AND (i.status_filter IS NULL
            OR lower(c.status) = lower(i.status_filter))

        AND (
            regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR (
                length(i.normalized_query) >= 3
                AND (
                    c.company_number % i.normalized_query
                    OR c.name %> i.search_query
                    OR c.old_name %> i.search_query
                )
            )
        )
)
"""

def search_companies(
    query: str,
    state: str | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> dict:

    query = query.strip()

    if len(query) < 2:
        raise ValueError("Search query must contain at least 2 characters.")

    if page < 1:
        raise ValueError("Page must be at least 1.")

    if not 1 <= limit <= 50:
        raise ValueError("Limit must be between 1 and 50.")

    normalized_query = normalize_query(query)

    offset = (page - 1) * limit

    params = (
        query,
        normalized_query,
        state,
        status,
    )

    with connect(
        settings.database_url.get_secret_value(),
        row_factory=dict_row,
    ) as conn:

        with conn.transaction():

            # Configure fuzzy matching thresholds for this transaction.
            conn.execute("""
                SELECT
                    set_config(
                        'pg_trgm.similarity_threshold',
                        '0.30',
                        true
                    ),
                    set_config(
                        'pg_trgm.word_similarity_threshold',
                        '0.35',
                        true
                    );
            """)

            # Get total matching records.
            count_query = SEARCH_CTE + """
                SELECT COUNT(*) AS total
                FROM matched;
            """

            total = conn.execute(
                count_query,
                params,
            ).fetchone()["total"]

            # Get only the requested page.
            results_query = SEARCH_CTE + """
                SELECT
                    company_number,
                    name,
                    old_name,
                    state,
                    incorporated,
                    status,
                    paid_up_capital_inr,
                    match_type,
                    relevance

                FROM matched

                ORDER BY
                    match_priority ASC,
                    relevance DESC,
                    name ASC,
                    company_number ASC

                LIMIT %s OFFSET %s;
            """

            rows = conn.execute(
                results_query,
                (*params, limit, offset),
            ).fetchall()

    total_pages = math.ceil(total / limit) if total else 0

    return {
        "items": rows,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_previous": page > 1,
    }
</CodeBlock>

### 2. Understand the search flow

For example, a user searches for `Aarohan Agro`.

<box border radius="lg" padding={3} gap={3}>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} align="center">
    **User enters search query**

    `Aarohan Agro`
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box border radius="md" padding={3} gap={1}>
    **Python normalizes the query**

    `aarohanagro`
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box border radius="md" padding={3} gap={2}>
    **PostgreSQL searches in priority order**
    <badge color="success">1. Exact CIN</badge>
    <badge color="success">2. Exact current name</badge>
    <badge color="success">3. Exact previous name</badge>
    <badge color="info">4. Fuzzy matches</badge>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} align="center">
    **Python returns one page**

    20 records + total count + pagination information
  </box>
</box>

### 3. Important things to understand

- `similarity()` measures trigram similarity between two strings.
- `word_similarity()` helps match a query against part of a longer company name.
- `%` and `%>` are PostgreSQL `pg_trgm` operators that apply the configured similarity thresholds.
- `LIMIT` and `OFFSET` ensure we don't return every company to the frontend.
- `COUNT(*)` gives the total number of matching records, not just the current page.

**One performance improvement we should make:** fuzzy CIN matching uses `company_number % normalized_query`. Your current schema has trigram indexes on `name` and `old_name`, but not necessarily on `company_number`. We'll add that index through a Python migration before performance testing.

### 4. Next step

We'll create `app/api/routes/companies.py` and expose this service through a FastAPI endpoint:

`GET /api/companies/search?q=Aarohan&page=1&limit=20`

Then we'll test it using Swagger at `/docs` before connecting React.

## You

next

## ChatGPT

## Step 3: Expose company search through FastAPI

Now we'll connect the Python search service to an API endpoint. React will call this endpoint instead of connecting directly to Neon.

The endpoint will support:

- Search query
- State filter
- Company status filter
- Pagination

**One correction before testing the previous service:** because `psycopg` uses `%s` placeholders, escape literal PostgreSQL trigram operators in parameterized queries. In `company_search.py`, change:

```python
c.company_number % i.normalized_query
OR c.name %> i.search_query
OR c.old_name %> i.search_query
```

to:

```python
c.company_number %% i.normalized_query
OR c.name %%> i.search_query
OR c.old_name %%> i.search_query
```

This prevents `psycopg` from interpreting those operators as parameter placeholders.

### 1. Create the route file

Create:

`app/api/routes/companies.py`

<CodeBlock language="python" editable>
from fastapi import APIRouter, HTTPException, Query

from app.schemas.search import CompanySearchResponse
from app.services.company_search import search_companies

router = APIRouter(
    prefix="/api/companies",
    tags=["Companies"],
)

@router.get(
    "/search",
    response_model=CompanySearchResponse,
)
def search_company_records(
    q: str = Query(
        min_length=2,
        max_length=100,
        description="Company name, previous name, or CIN",
    ),
    state: str | None = Query(default=None, max_length=100),
    status: str | None = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
):
    try:
        return search_companies(
            query=q,
            state=state,
            status=status,
            page=page,
            limit=limit,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc
</CodeBlock>

### 2. Register the route in FastAPI

Find your FastAPI application entry point. It may be `app/main.py`.

Add the router:

<CodeBlock language="python" editable>
from fastapi import FastAPI

from app.api.routes.companies import router as companies_router

app = FastAPI(
    title="FileSure API",
    version="1.0.0",
)

app.include_router(companies_router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}
</CodeBlock>

If you already have a `FastAPI()` instance, don't create another one. Just import and register the router using `include_router()`.

### 3. Run the backend

From your project root:

```bash
uvicorn app.main:app --reload
```

Open:

<Link url="http://127.0.0.1:8000/docs" title="Open FastAPI Swagger documentation"/>

You should see the `Companies` section and the `/api/companies/search` endpoint.

### 4. Test the endpoint

Try these requests in Swagger:

| Test | Query |
|---|---|
| Company name | `?q=Aarohan` |
| Previous name | `?q=Everline Foods` |
| CIN | `?q=U67246MH2007PTC135483` |
| State filter | `?q=Aarohan&state=Maharashtra` |
| Status filter | `?q=Aarohan&status=Active` |
| Pagination | `?q=Aarohan&page=2&limit=10` |

Expected response structure:

```json
{
  "items": [
    {
      "company_number": "U67246MH2007PTC135483",
      "name": "Aarohan Agro Private Limited",
      "old_name": null,
      "state": "Maharashtra",
      "incorporated": "2007-06-20",
      "status": "Active",
      "paid_up_capital_inr": 13900000,
      "match_type": "Exact current name"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "total_pages": 1,
  "has_next": false,
  "has_previous": false
}
```

*The example is illustrative; your actual results depend on your imported dataset.*

---

### What we've built so far

<box border radius="lg" padding={3} gap={2}>
  <row align="center">
    <icon name="check-circle-filled" color="success" />
    **Neon PostgreSQL schema and indexes**
  </row>
  <row align="center">
    <icon name="check-circle-filled" color="success" />
    **Python CSV importer**
  </row>
  <row align="center">
    <icon name="check-circle-filled" color="success" />
    **Python search service**
  </row>
  <row align="center">
    <icon name="check-circle-filled" color="success" />
    **FastAPI search endpoint**
  </row>
  <divider color="subtle"/>
  <row align="center">
    <icon name="circle" color="secondary" />
    **Search API testing and performance tuning**
  </row>
  <row align="center">
    <icon name="circle" color="secondary" />
    **React + TypeScript frontend**
  </row>
</box>

**Your next task:** Run the backend and test the exact CIN and company-name searches in Swagger. Share any errors or the response you receive. Then we'll verify fuzzy matching and database performance before building the frontend.

## You

fastapi versions

## ChatGPT

For FileSure, I recommend **FastAPI 0.168.4**, the latest release listed on PyPI as of December 23, 2026. It supports Python 3.12. <Cite refs={["turn550601search1","turn550601search0"]}/>

## Recommended versions

| Package | Version |
|---|---:|
| FastAPI | `0.168.4` |
| Uvicorn | `0.40.0` |
| Pydantic | `2.14.4` |
| Pydantic Settings | `2.16.4` |

## Install using uv

```bash
uv add "fastapi==0.168.4" "uvicorn[standard]==0.40.0"
```

If Pydantic and Pydantic Settings are already installed, keep your existing compatible versions. Otherwise:

```bash
uv add "pydantic==2.14.4" "pydantic-settings==2.16.4"
```

## Verify installed versions

```bash
uv run python -c "import fastapi, uvicorn, pydantic; print('FastAPI:', fastapi.__version__); print('Uvicorn:', uvicorn.__version__); print('Pydantic:', pydantic.__version__)"
```

**My recommendation:** Pin exact versions in FileSure so your local development and deployment environments use consistent dependencies.

Official guidance: <Link ref="turn550601search11" title="FastAPI version pinning"/>.

## You

result = context.run(func, *args)
             ^^^^^^^^^^^^^^^^^^^^^^^^
  File "/home/user/GEN_AI_PROJECTS/FileSure/.venv/lib/python3.12/site-packages/fastapi/telemetry/_api.py", line 251, in _run_sync_endpoint
    return function(**arguments)
           ^^^^^^^^^^^^^^^^^^^^^
  File "/home/user/GEN_AI_PROJECTS/FileSure/app/api/routes/companies.py", line 29, in search_company_records
    return search_companies(
           ^^^^^^^^^^^^^^^^^
  File "/home/user/GEN_AI_PROJECTS/FileSure/app/services/company_search.py", line 157, in search_companies
    settings.neon_database_url(),
    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
TypeError: 'str' object is not callable

## ChatGPT

The error is straightforward: you're calling a **string as if it were a function**.

Your code currently has:

```python
settings.neon_database_url()
```

But `neon_database_url` is a string, not a method.

### Fix

If your `settings/config.py` defines:

```python
neon_database_url: str
```

Change line 157 in `company_search.py` to:

```python
with connect(
    settings.neon_database_url,
    row_factory=dict_row,
) as conn:
```

If you're using the earlier `SecretStr` configuration with `database_url`, use:

```python
with connect(
    settings.database_url.get_secret_value(),
    row_factory=dict_row,
) as conn:
```

### Why did this happen?

| Expression | Meaning |
|---|---|
| `settings.neon_database_url` | Access a string |
| `settings.neon_database_url()` | Attempt to call a string |
| `settings.database_url.get_secret_value()` | Retrieve the actual string from `SecretStr` |

**My recommendation:** Keep one consistent setting name throughout FileSure. Since your earlier configuration used `database_url: SecretStr`, I'd stick with that.

Restart Uvicorn and test again. If another error appears, share the traceback.

## You

its working fine

## ChatGPT

Great! Your FastAPI search endpoint is now working with Neon PostgreSQL. 

Next, let's test these four cases before moving to React:

1. **Exact match:** Full company name.
2. **Previous name:** Search using `old_name`.
3. **Typo tolerance:** Try `Aarohan Agro` → `Aarohan Agroo`.
4. **Duplicate names:** Search `Aarohan Agro` and verify both companies appear with their distinct CINs.

Also test pagination with `limit=1`.

Once these work, we'll build the React + TypeScript frontend with debouncing, filters, and pagination.

## You

code to activate env uv

## ChatGPT

If you created your environment using `uv`, activate it on Ubuntu with:

```bash
source .venv/bin/activate
```

From your FileSure project directory:

```bash
cd ~/GEN_AI_PROJECTS/FileSure
source .venv/bin/activate
```

**Alternative:** Run commands without activating:

```bash
uv run python --version
uv run uvicorn app.main:app --reload
```

To deactivate:

```bash
deactivate
```

## You

all are working fine

## ChatGPT

Excellent! Your backend search is working correctly.

We've verified:
- Exact company-name matching
- Previous-name matching
- Typo-tolerant search
- Duplicate company-name handling using CIN
- Pagination

## Next: Build the React + TypeScript frontend

We'll implement it in this order:

1. Set up React + TypeScript using Vite.
2. Build the search bar with 300ms debouncing.
3. Connect it to your FastAPI endpoint.
4. Add state and company-status filters.
5. Display company results with CIN and company details.
6. Add pagination, loading indicators and empty states.
7. Make the UI responsive.

**We'll keep all database operations in Python.** React will only communicate with FastAPI through HTTP requests.

Let's start with the React project setup.

## You

ok

## ChatGPT

Let's start with the frontend setup.

### Step 1: Create React + TypeScript using Vite

Open a new terminal in your FileSure project root:

```bash
cd ~/GEN_AI_PROJECTS/FileSure

npm create vite@latest frontend -- --template react-ts

cd frontend

npm install
```

### Step 2: Start the frontend

```bash
npm run dev
```

Open the local URL shown in your terminal, usually:

`http://localhost:5173`

### Step 3: Understand the structure

```text
FileSure/
├── app/                  # FastAPI backend
│   ├── api/
│   ├── schemas/
│   └── services/
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
│
└── .venv/
```

**Important:** Keep the backend and frontend in separate terminals.

- Terminal 1: `uvicorn app.main:app --reload`
- Terminal 2: `cd frontend && npm run dev`

Once the default Vite React page appears, tell me. We'll build the company search interface next.

## You

Which linter to use?
│  ● Oxlint
│  ○ ESLint
│  ↑/↓ to navigate • Enter: confirm
└

## ChatGPT

Choose **ESLint**.

<badge color="success">Recommended</badge> ESLint

Why?
- Mature ecosystem and widely used in React + TypeScript projects.
- Excellent React Hooks and TypeScript rules.
- Strong editor integration.
- Easier to find community support and troubleshooting resources.

**Select ESLint and press Enter.**

## You

Add Vite DevTools?
│  ● No
│  ○ Yes
│  ↑/↓ to navigate • Enter: confirm

## ChatGPT

Choose **No** and press Enter.

Vite DevTools aren't necessary for FileSure. We can use browser DevTools and React Developer Tools when debugging.

## You

VITE v8.4.5  ready in 330 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help

## ChatGPT

Perfect! Your React + TypeScript frontend is running successfully at `http://localhost:5173/`.

## Step 2: Install frontend dependencies

Open another terminal inside `frontend`:

```bash
npm install lucide-react
```

We'll use Lucide for clean search, filter, pagination and status icons.

## Step 3: Prepare the frontend structure

Inside `frontend/src`, create:

```text
src/
├── components/
│   ├── SearchBar.tsx
│   ├── FilterPanel.tsx
│   ├── CompanyCard.tsx
│   └── Pagination.tsx
│
├── services/
│   └── companyApi.ts
│
├── types/
│   └── company.ts
│
├── App.tsx
├── App.css
├── index.css
└── main.tsx
```

### What each file does

| File | Responsibility |
|---|---|
| `company.ts` | TypeScript data types |
| `companyApi.ts` | Calls FastAPI |
| `SearchBar.tsx` | Search input |
| `FilterPanel.tsx` | State and status filters |
| `CompanyCard.tsx` | Displays company details |
| `Pagination.tsx` | Handles pages |
| `App.tsx` | Combines everything |

**Next:** We'll define the TypeScript interfaces to match your FastAPI response exactly. This ensures the frontend and backend communicate reliably.

## You

next

## ChatGPT

## Step 3: Define TypeScript types

Before building components, let's make sure React understands the data returned by FastAPI.

Create:

`frontend/src/types/company.ts`

<CodeBlock language="typescript" editable>
export type MatchType =
  | "Exact CIN"
  | "Exact current name"
  | "Exact previous name"
  | "Similar match";

export interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: number | null;
  match_type: MatchType;
}

export interface CompanySearchResponse {
  items: Company[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface CompanySearchParams {
  q: string;
  state?: string;
  status?: string;
  page?: number;
  limit?: number;
}
</CodeBlock>

### Understand the important concepts

**1. `interface Company`**

Describes one company returned by your FastAPI backend.

For example:

```typescript
const company: Company = {
  company_number: "U67246MH2007PTC135483",
  name: "Aarohan Agro Private Limited",
  old_name: null,
  state: "Maharashtra",
  incorporated: "2007-06-20",
  status: "Active",
  paid_up_capital_inr: 13900000,
  match_type: "Exact current name"
};
```

**2. Why `string | null`?**

```typescript
old_name: string | null;
```

Some companies don't have a previous name. Python's `None` becomes JSON `null`, so TypeScript must support both.

**3. Why is `incorporated` a string?**

The backend serializes Python's `date` into an ISO date string, such as `"2007-06-20"`.

**4. Why use `MatchType`?**

It restricts the value to four valid match categories. This prevents accidental misspellings in your UI code.

---

## Step 4: Create the API service

Create:

`frontend/src/services/companyApi.ts`

<CodeBlock language="typescript" editable>
import type {
  CompanySearchParams,
  CompanySearchResponse,
} from "../types/company";

const API_BASE_URL = "http://127.0.0.1:8000";

export async function searchCompanies(
  params: CompanySearchParams,
  signal?: AbortSignal,
): Promise<CompanySearchResponse> {

  const url = new URL(
    `${API_BASE_URL}/api/companies/search`
  );

  url.searchParams.set("q", params.q);
  url.searchParams.set("page", String(params.page ?? 1));
  url.searchParams.set("limit", String(params.limit ?? 20));

  if (params.state) {
    url.searchParams.set("state", params.state);
  }

  if (params.status) {
    url.searchParams.set("status", params.status);
  }

  const response = await fetch(url, { signal });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail ?? `Request failed: ${response.status}`
    );
  }

  return response.json() as Promise<CompanySearchResponse>;
}
</CodeBlock>

### Understand the API call

When React calls:

```typescript
searchCompanies({
  q: "Aarohan",
  page: 1,
  limit: 20,
});
```

It sends:

```text
GET http://127.0.0.1:8000/api/companies/search?q=Aarohan&page=1&limit=20
```

The `AbortSignal` lets us cancel an older request when the user changes their search. We'll use it when implementing debouncing.

---

<badge color="success">Milestone</badge> You now have the frontend data contract and API communication layer.

**Next:** We'll configure CORS in FastAPI so your React application running on port `5173` can communicate with the backend on port `8000`.

## You

next

## ChatGPT

## Step 5: Configure CORS in FastAPI

Your frontend and backend run on different ports:

- React: `http://localhost:5173`
- FastAPI: `http://127.0.0.1:8000`

Browsers treat different origins as separate. CORS allows your frontend to access your backend.

### 1. Update `app/main.py`

Add `CORSMiddleware`.

<CodeBlock language="python" editable>
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.companies import router as companies_router

app = FastAPI(
    title="FileSure API",
    version="1.0.0",
)

# Allow the local React development server.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(companies_router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}
</CodeBlock>

### 2. Restart FastAPI

```bash
uvicorn app.main:app --reload
```

### 3. Test the connection

Open your browser:

<Link url="http://localhost:5173/" title="React frontend"/>

Open browser DevTools → Console.

You can test the API directly from the browser console:

```javascript
fetch(
  "http://127.0.0.1:8000/api/companies/search?q=Aarohan"
)
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error(error));
```

You should see your company search response in the console.

---

<badge color="success">Next milestone</badge>

Now we'll build the actual FileSure interface:

- Search bar with 300ms debounce.
- Loading indicator.
- Search results.
- Empty state.
- Error handling.

We'll start with the main `App.tsx` and keep the components separated.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$ fetch(
  "http://127.0.0.1:8000/api/companies/search?q=Aarohan"
)
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error(error));
bash: syntax error near unexpected token `newline'
bash: http://127.0.0.1:8000/api/companies/search?q=Aarohan: No such file or directory
bash: syntax error near unexpected token `)'
bash: syntax error near unexpected token `response'
bash: syntax error near unexpected token `data'
bash: syntax error near unexpected token `error'
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$

## ChatGPT

You're running JavaScript code in the **Ubuntu terminal (Bash)**. That's why you're getting syntax errors.

The `fetch()` command is JavaScript, not a Linux command.

### Option 1: Run it in your browser (recommended)

1. Open `http://localhost:5173/`.
2. Press `F12`.
3. Select the **Console** tab.
4. Paste this code:

```javascript
fetch("http://127.0.0.1:8000/api/companies/search?q=Aarohan")
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error(error));
```

### Option 2: Test directly from Ubuntu terminal

Use `curl` instead:

```bash
curl "http://127.0.0.1:8000/api/companies/search?q=Aarohan"
```

To format the JSON:

```bash
curl -s "http://127.0.0.1:8000/api/companies/search?q=Aarohan" | python -m json.tool
```

**My recommendation:** Use `curl` for backend testing and browser DevTools for frontend-to-backend CORS testing.

Try Option 1 and check whether the company results appear in the browser console.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$ curl -s "http://127.0.0.1:8000/api/companies/search?q=Aarohan" | python -m json.tool
{
    "items": [
        {
            "company_number": "U84883GJ2013PLC125071",
            "name": "Aarohan Agro Limited",
            "old_name": null,
            "state": "Gujarat",
            "incorporated": "2013-06-10",
            "status": "Strike Off",
            "paid_up_capital_inr": "21400000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U62177TG1996PTC124660",
            "name": "Aarohan Agro Private Limited",
            "old_name": null,
            "state": "Telangana",
            "incorporated": "1996-08-06",
            "status": "Amalgamated",
            "paid_up_capital_inr": "9400000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U67246MH2007PTC135483",
            "name": "Aarohan Agro Private Limited",
            "old_name": null,
            "state": "Maharashtra",
            "incorporated": "2007-06-20",
            "status": "Active",
            "paid_up_capital_inr": "13900000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U74676WB2022PTC113152",
            "name": "Aarohan Chemicals India Private Limited",
            "old_name": null,
            "state": "West Bengal",
            "incorporated": "2022-11-05",
            "status": "Active",
            "paid_up_capital_inr": "1400000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U49302KL1994PLC166445",
            "name": "Aarohan Electricals India Limited",
            "old_name": null,
            "state": "Kerala",
            "incorporated": "1994-08-26",
            "status": "Amalgamated",
            "paid_up_capital_inr": "35600000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U68150GJ2015PTC138223",
            "name": "Aarohan Electricals India Private Limited",
            "old_name": null,
            "state": "Gujarat",
            "incorporated": "2015-09-05",
            "status": "Active",
            "paid_up_capital_inr": "15000000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U72470TG1995PTC145484",
            "name": "Aarohan Electricals India Private Limited",
            "old_name": null,
            "state": "Telangana",
            "incorporated": "1995-06-02",
            "status": "Amalgamated",
            "paid_up_capital_inr": "34100000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U26090DL2003PTC124112",
            "name": "Aarohan Foods Private Limited",
            "old_name": null,
            "state": "Delhi",
            "incorporated": "2003-08-10",
            "status": "Under Liquidation",
            "paid_up_capital_inr": "5000000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U30439MH2002PTC168500",
            "name": "Aarohan Foods Private Limited",
            "old_name": null,
            "state": "Maharashtra",
            "incorporated": "2002-05-15",
            "status": "Under Liquidation",
            "paid_up_capital_inr": "22500000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U81513WB1996PTC161102",
            "name": "Aarohan Infra (India) Private Limited",
            "old_name": null,
            "state": "West Bengal",
            "incorporated": "1996-03-23",
            "status": "Active",
            "paid_up_capital_inr": "25500000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U63509RJ2008PTC123427",
            "name": "Aarohan Infra India Private Limited",
            "old_name": null,
            "state": "Rajasthan",
            "incorporated": "2008-06-17",
            "status": "Strike Off",
            "paid_up_capital_inr": "30000000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U96968TN1999PTC156581",
            "name": "Aarohan Logistics India Private Limited",
            "old_name": null,
            "state": "Tamil Nadu",
            "incorporated": "1999-06-05",
            "status": "Active",
            "paid_up_capital_inr": "4700000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U19826UP2022PTC129318",
            "name": "Aarohan Logistics Private Limited",
            "old_name": "Westbrooke Healthcare Private Limited",
            "state": "Uttar Pradesh",
            "incorporated": "2022-07-18",
            "status": "Amalgamated",
            "paid_up_capital_inr": "200000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U84305KL1999PLC108905",
            "name": "Aarohan Packaging India Limited",
            "old_name": null,
            "state": "Kerala",
            "incorporated": "1999-08-08",
            "status": "Active",
            "paid_up_capital_inr": "18500000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U27749GJ2000PTC133565",
            "name": "Aarohan Software Private Limited",
            "old_name": "Udayan Agro Private Limited",
            "state": "Gujarat",
            "incorporated": "2000-11-13",
            "status": "Strike Off",
            "paid_up_capital_inr": "10900000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U17988DL1997PTC166993",
            "name": "Aarohan Steels Private Limited",
            "old_name": null,
            "state": "Delhi",
            "incorporated": "1997-04-04",
            "status": "Active",
            "paid_up_capital_inr": "49200000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U33639UP1993PTC111097",
            "name": "Aarohan Steels Private Limited",
            "old_name": "Parvatiya Logistics Pvt Ltd",
            "state": "Uttar Pradesh",
            "incorporated": "1993-11-02",
            "status": "Active",
            "paid_up_capital_inr": "31800000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U96869UP1985PTC178638",
            "name": "Parvatiya Packaging India Private Limited",
            "old_name": "Aarohan Foods Pvt Ltd",
            "state": "Uttar Pradesh",
            "incorporated": "1985-05-25",
            "status": "Active",
            "paid_up_capital_inr": "5400000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U86370TN2015PTC152471",
            "name": "Yashodeep Foods India Private Limited",
            "old_name": "Aarohan Foods Pvt Ltd",
            "state": "Tamil Nadu",
            "incorporated": "2015-08-07",
            "status": "Active",
            "paid_up_capital_inr": "6000000",
            "match_type": "Similar match"
        },
        {
            "company_number": "U55060GJ1987PTC151649",
            "name": "Everline Agro Private Limited",
            "old_name": "Manthan Agro Pvt Ltd",
            "state": "Gujarat",
            "incorporated": "1987-11-18",
            "status": "Strike Off",
            "paid_up_capital_inr": "30400000",
            "match_type": "Similar match"
        }
    ],
    "total": 22,
    "page": 1,
    "limit": 20,
    "total_pages": 2,
    "has_next": true,
    "has_previous": false
}

## ChatGPT

Perfect! <badge color="success">API working</badge>

Your response confirms that:

- Neon is returning company records.
- Pagination works (`20` results out of `22`).
- Duplicate company names are preserved.
- Previous company names are included.
- Capital values are returned as decimal strings, which is expected for PostgreSQL `NUMERIC`.

### One improvement before frontend development

I noticed something worth fixing.

Your query is `Aarohan`, but results such as `Parvatiya Packaging India Private Limited` appear because their **old name** contains `Aarohan`.

That's valid, but we should distinguish relevance more clearly:

1. Exact CIN
2. Exact current company name
3. Exact previous company name
4. Similar current company name
5. Similar previous company name

This makes results more predictable and easier to understand.

We can improve the ranking later without changing the API response structure.

## Next: Build the actual search interface

We'll now create:

- Search input with 300ms debounce.
- Company result cards.
- Match-type labels.
- Loading and error states.
- Pagination.

We'll also make the interface display capital in readable Indian currency format (e.g. ₹1.39 Cr).

Let's start with `App.tsx`.

## You

ok

## ChatGPT

Let's build the main FileSure search interface.

## Step 6: Build `App.tsx`

We'll implement the search functionality first, then split the UI into reusable components.

Replace `frontend/src/App.tsx` with:

<CodeBlock language="tsx" editable>
import { useEffect, useState } from "react";
import { Search, Loader2, Building2 } from "lucide-react";

import { searchCompanies } from "./services/companyApi";
import type {
  Company,
  CompanySearchResponse,
} from "./types/company";

import "./App.css";

function formatCapital(value: number | null): string {
  if (value === null) return "Not available";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function App() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [results, setResults] =
    useState<CompanySearchResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);

  // Debounce: wait 300ms after the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch results when search query or page changes.
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function fetchCompanies() {
      setLoading(true);
      setError(null);

      try {
        const data = await searchCompanies(
          {
            q: debouncedQuery,
            page,
            limit: 20,
          },
          controller.signal,
        );

        setResults(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong.",
        );

        setResults(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchCompanies();

    return () => controller.abort();
  }, [debouncedQuery, page]);

  function renderCompany(company: Company) {
    return (
      <article
        className="company-card"
        key={company.company_number}
      >
        <div className="company-header">
          <div>
            <h3>{company.name}</h3>

            {company.old_name && (
              <p className="old-name">
                Previously: {company.old_name}
              </p>
            )}
          </div>

          <span className={`status ${company.status
            .toLowerCase()
            .replaceAll(" ", "-")}`}>
            {company.status}
          </span>
        </div>

        <p className="cin">
          CIN: {company.company_number}
        </p>

        <div className="company-details">
          <span>📍 {company.state}</span>

          <span>
            Incorporated: {company.incorporated}
          </span>

          <span>
            Capital: {formatCapital(
              company.paid_up_capital_inr
            )}
          </span>
        </div>

        <span className="match-type">
          {company.match_type}
        </span>
      </article>
    );
  }

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="brand">
          <Building2 size={28} />
          <h1>FileSure</h1>
        </div>

        <p>Company Registry Search</p>
      </header>

      <section className="search-section">
        <h2>Find a company</h2>

        <p>
          Search by company name, previous name, or CIN.
        </p>

        <div className="search-box">
          <Search size={20} />

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter company name or CIN..."
            aria-label="Search companies"
          />
        </div>
      </section>

      <section className="results-section">
        {query.trim().length < 2 && (
          <div className="empty-state">
            Enter at least 2 characters to search.
          </div>
        )}

        {loading && (
          <div className="loading-state">
            <Loader2 className="spinner" size={24} />
            Searching companies...
          </div>
        )}

        {error && !loading && (
          <div className="error-state">
            {error}
          </div>
        )}

        {!loading && !error && results && (
          <>
            <div className="results-heading">
              <h2>Search results</h2>
              <span>{results.total} companies found</span>
            </div>

            {results.items.length > 0 ? (
              results.items.map(renderCompany)
            ) : (
              <div className="empty-state">
                No companies found. Try another name or CIN.
              </div>
            )}

            {results.total_pages > 1 && (
              <div className="pagination">
                <button
                  disabled={!results.has_previous}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {results.page} of {results.total_pages}
                </span>

                <button
                  disabled={!results.has_next}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default App;
</CodeBlock>

## Step 7: Add styling

Replace `frontend/src/App.css`:

<CodeBlock language="css" editable>
.app-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 40px 24px;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 60px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #2563eb;
}

.brand h1 {
  font-size: 26px;
}

.app-header p {
  color: #64748b;
}

.search-section {
  margin-bottom: 35px;
}

.search-section h2 {
  font-size: 32px;
  margin-bottom: 8px;
}

.search-section p {
  color: #64748b;
  margin-bottom: 24px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: white;
}

.search-box:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px #2563eb20;
}

.search-box input {
  border: none;
  outline: none;
  width: 100%;
  font-size: 16px;
}

.results-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.results-heading span {
  color: #64748b;
}

.company-card {
  padding: 22px;
  margin-bottom: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: white;
}

.company-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.company-header h3 {
  font-size: 18px;
  margin-bottom: 6px;
}

.old-name,
.cin {
  color: #64748b;
  font-size: 13px;
}

.cin {
  margin: 14px 0;
}

.company-details {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  color: #475569;
  font-size: 14px;
}

.status,
.match-type {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 12px;
  background: #f1f5f9;
  color: #334155;
}

.status.active {
  background: #dcfce7;
  color: #166534;
}

.status.strike-off {
  background: #fee2e2;
  color: #991b1b;
}

.match-type {
  margin-top: 15px;
}

.loading-state,
.empty-state,
.error-state {
  padding: 35px;
  text-align: center;
  color: #64748b;
}

.error-state {
  color: #b91c1c;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin: 30px 0;
}

.pagination button {
  padding: 10px 18px;
  border: 1px solid #cbd5e1;
  background: white;
  border-radius: 8px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .app-container {
    padding: 24px 14px;
  }

  .app-header {
    margin-bottom: 40px;
  }

  .app-header p {
    display: none;
  }

  .company-header {
    flex-direction: column;
  }

  .company-details {
    flex-direction: column;
    gap: 8px;
  }

  .results-heading {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</CodeBlock>

## Step 8: Update global CSS

Replace `frontend/src/index.css`:

<CodeBlock language="css" editable>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  font-family: Inter, system-ui, sans-serif;
  background: #f8fafc;
  color: #0f172a;
}

button,
input {
  font: inherit;
}
</CodeBlock>

## Step 9: Test it

Keep both servers running:

```bash
# Terminal 1: Backend
uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend
npm run dev
```

Open `http://localhost:5173/` and search for:

- `Aarohan`
- `Aarohan Agro`
- A full CIN
- `Everline Foods`

<badge color="success">Expected result</badge> You should see company cards with their names, CINs, state, registration date, status, capital and match type.

**One note:** The current API returns capital as a decimal string because PostgreSQL `NUMERIC` is serialized that way. JavaScript's number formatter accepts numeric values, but convert the value explicitly with `Number(value)` if TypeScript or runtime testing shows a string.

After testing, share a screenshot or any error. We'll then improve the UI and add the state/status filters.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$ npm run dev

> frontend@0.0.0 dev
> vite

  VITE v8.4.5  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
3:40:26 PM [vite] (client) dependency optimized: lucide-react
3:40:26 PM [vite] (client) optimized dependencies changed. reloading

## ChatGPT

Great! Vite is running successfully, and `lucide-react` has been optimized. No errors are visible in this terminal output.

### Now test FileSure

Open [http://localhost:5173/](http://localhost:5173/).

Try these searches:

1. `Aarohan`
2. `Aarohan Agro`
3. `Everline Foods`
4. A complete CIN.

Check whether:
- Results appear after you stop typing.
- Company details are displayed correctly.
- Duplicate names appear as separate records.
- Next/Previous pagination works.
- No-result searches display an empty state.

**One thing to check:** Your backend must also be running in a separate terminal.

Once you've tested the UI, share a screenshot. We'll add state and company-status filters next.

## You

it shows blank

## ChatGPT

If the entire page is blank, let's debug it before changing any code.

Even without the backend running, our React app should display the FileSure heading and search bar. So this is likely a frontend rendering or compilation issue.

### Step 1: Check browser errors

1. Open `http://localhost:5173/`.
2. Press `F12`.
3. Open the **Console** tab.
4. Look for red error messages.

### Step 2: Check the Vite terminal

Look at the terminal where you ran:

```bash
npm run dev
```

Check whether it displays errors such as:
- Failed to compile.
- Failed to resolve import.
- TypeScript errors.
- Runtime errors.

### Step 3: Verify `main.tsx`

It should look like this:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

**Send me the first red error from your browser Console.** I'll identify the exact issue and give you the fix rather than guessing.

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)