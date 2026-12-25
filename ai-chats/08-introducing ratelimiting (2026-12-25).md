# Build Company Search (7)

> Conversation link : https://chatgpt.com/c/6b2bc17f-d9f0-83e8-99f9-896e0d842e05
> Model : GPT 6 mini
> Created : Dec 23, 2026, 6:11 PM
> Updated : Dec 24, 2026, 12:52 PM
> Messages : 41

## ChatGPT

Great. Before building the page, one important type correction: **directory records don't contain `match_type`**, unlike search results. So we'll give the directory its own TypeScript types instead of reusing the search response type. This keeps the existing Company Search untouched.

### Step 1 — Create `src/types/directory.ts`

From your `frontend` folder:

```bash
touch src/types/directory.ts
```

Add:

```ts
export interface DirectoryCompany {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: string | null;
}

export interface CompanyDirectoryResponse {
  items: DirectoryCompany[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}
```

### Step 2 — Update `src/services/directoryApi.ts`

Change the import and return type to:

```ts
import type { CompanyDirectoryResponse } from "../types/directory";
```

And:

```ts
): Promise<CompanyDirectoryResponse> {
```

Keep the rest of your API function unchanged.

**Why this separation?** Search results include a `match_type` such as `"Exact CIN"`, but directory records don't. Separate types prevent TypeScript from assuming a field exists when the API never sends it.

Once done, tell me **next**. We'll build the Companies directory page with its table, filters, and pagination.

## You

i updated&#x20;
```ts
import type { CompanyDirectoryResponse } from "../types/directory"; next what i need to do
```

## ChatGPT

Now we'll create the actual **Companies Directory page**. It will load companies from your `/directory` endpoint, display them in a table, and support state/status filters and pagination.

### Step 1 — Create `src/pages/CompaniesPage.tsx`

Run:

```bash
touch src/pages/CompaniesPage.tsx
```

Paste this code:

<CodeBlock language="tsx" editable>
import { useEffect, useState } from "react";

import { getCompanyDirectory } from "../services/directoryApi";
import { getCompanyFilters } from "../services/companyApi";

import type {
  CompanyDirectoryResponse,
  DirectoryCompany,
} from "../types/directory";

import type { CompanyFilters } from "../types/company";

import "./CompaniesPage.css";

const PAGE_SIZE = 20;

function CompaniesPage() {
  const [companies, setCompanies] =
    useState<DirectoryCompany[]>([]);

  const [filters, setFilters] = useState<CompanyFilters>({
    states: [],
    statuses: [],
  });

  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load available filter options.
  useEffect(() => {
    async function loadFilters() {
      try {
        const result = await getCompanyFilters();
        setFilters(result);
      } catch (err) {
        console.error("Failed to load filters:", err);
      }
    }

    loadFilters();
  }, []);

  // Load directory whenever filters or page changes.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCompanies() {
      try {
        setLoading(true);
        setError(null);

        const result: CompanyDirectoryResponse =
          await getCompanyDirectory(
            {
              state: selectedState || undefined,
              status: selectedStatus || undefined,
              page,
              limit: PAGE_SIZE,
            },
            controller.signal,
          );

        setCompanies(result.items);
        setTotal(result.total);
        setTotalPages(result.total_pages);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load companies.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCompanies();

    return () => controller.abort();
  }, [selectedState, selectedStatus, page]);

  function handleStateChange(value: string) {
    setSelectedState(value);
    setPage(1);
  }

  function handleStatusChange(value: string) {
    setSelectedStatus(value);
    setPage(1);
  }

  return (
    <section className="companies-page">
      <div className="companies-toolbar">
        <div>
          <h2>Company Directory</h2>
          <p>Browse and explore registered companies.</p>
        </div>

        <div className="directory-filters">
          <select
            value={selectedState}
            onChange={(e) => handleStateChange(e.target.value)}
          >
            <option value="">All states</option>
            {filters.states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => handleStatusChange(e.target.value)}
          >
            <option value="">All statuses</option>
            {filters.statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="directory-summary">
        <span>
          {total.toLocaleString("en-IN")} companies found
        </span>
      </div>

      {loading ? (
        <div className="directory-message">
          Loading companies...
        </div>
      ) : error ? (
        <div className="directory-error">{error}</div>
      ) : companies.length === 0 ? (
        <div className="directory-message">
          No companies found for the selected filters.
        </div>
      ) : (
        <>
          <div className="directory-table-wrapper">
            <table className="directory-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>CIN</th>
                  <th>State</th>
                  <th>Incorporated</th>
                  <th>Status</th>
                  <th>Paid-up Capital</th>
                </tr>
              </thead>

              <tbody>
                {companies.map((company) => (
                  <tr key={company.company_number}>
                    <td>
                      <div className="directory-company-name">
                        {company.name}
                      </div>

                      {company.old_name && (
                        <div className="directory-old-name">
                          Formerly: {company.old_name}
                        </div>
                      )}
                    </td>

                    <td>{company.company_number}</td>
                    <td>{company.state}</td>
                    <td>{company.incorporated || "—"}</td>
                    <td>
                      <span className="directory-status">
                        {company.status}
                      </span>
                    </td>
                    <td>
                      {company.paid_up_capital_inr
                        ? `₹${Number(
                            company.paid_up_capital_inr,
                          ).toLocaleString("en-IN")}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="directory-pagination">
            <span>
              Page {page} of {totalPages}
            </span>

            <div>
              <button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default CompaniesPage;
</CodeBlock>

### Step 2 — One important check

Your `directoryApi.ts` function must now have this return type:

```ts
): Promise<CompanyDirectoryResponse> {
```

It should also pass the `signal` to `fetch`, as in the earlier implementation. This lets the page cancel outdated requests when the user changes filters or pages quickly.

**Don't change `App.tsx yet.** First create this page and tell me whether TypeScript reports any errors. Then we'll connect it to the Companies sidebar item and style the directory.

## You

import type { CompanySearchResponse } from "../types/company";
import type { CompanyDirectoryResponse } from "../types/directory";

export interface DirectoryParams {
  state?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export async function getCompanyDirectory(
  params: DirectoryParams = {},
  signal?: AbortSignal,
): Promise<CompanySearchResponse> {
  const searchParams = new URLSearchParams();

  if (params.state) {
    searchParams.set("state", params.state);
  }

  if (params.status) {
    searchParams.set("status", params.status);
  }

  searchParams.set("page", String(params.page ?? 1));
  searchParams.set("limit", String(params.limit ?? 20));

  const response = await fetch(
    `http://127.0.0.1:8000/api/companies/directory?${searchParams.toString()}`,
    { signal },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || "Failed to load company directory.",
    );
  }

  return response.json();
}

## ChatGPT

You have imported `CompanyDirectoryResponse`, but the function is still returning `CompanySearchResponse`.

Let's correct that. You also no longer need the `CompanySearchResponse` import.

### Replace the first two lines

```ts
import type { CompanyDirectoryResponse } from "../types/directory";
```

### Change the function return type

Currently:

```ts
): Promise<CompanySearchResponse> {
```

Change to:

```ts
): Promise<CompanyDirectoryResponse> {
```

### Your corrected file should look like this

<CodeBlock language="typescript" editable>
import type { CompanyDirectoryResponse } from "../types/directory";

export interface DirectoryParams {
  state?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export async function getCompanyDirectory(
  params: DirectoryParams = {},
  signal?: AbortSignal,
): Promise<CompanyDirectoryResponse> {
  const searchParams = new URLSearchParams();

  if (params.state) {
    searchParams.set("state", params.state);
  }

  if (params.status) {
    searchParams.set("status", params.status);
  }

  searchParams.set("page", String(params.page ?? 1));
  searchParams.set("limit", String(params.limit ?? 20));

  const response = await fetch(
    `http://127.0.0.1:8000/api/companies/directory?${searchParams.toString()}`,
    { signal },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || "Failed to load company directory.",
    );
  }

  return response.json();
}
</CodeBlock>

**Why?** `CompanySearchResponse` expects search-specific company records containing `match_type`. `CompanyDirectoryResponse` correctly represents the directory API response.

Now save the file and create `CompaniesPage.tsx` using the code from my previous message. Tell me if you get any TypeScript errors.

## You

done next

## ChatGPT

Good. Now let's connect the Companies Directory page to your dashboard.

### Step 3 — Update `src/App.tsx`

**1. Add this import:**

```tsx
import CompaniesPage from "./pages/CompaniesPage";
```

**2. Find this section in your JSX:**

```tsx
{activePage === "search" ? (
  <SearchPage
    initialSearch={historySelection}
    onSearchCompleted={setHistory}
  />
) : activePage === "history" ? (
  <SearchHistory
    history={history}
    onSearchAgain={handleSearchAgain}
    onDelete={handleDeleteHistory}
    onClear={handleClearHistory}
  />
) : (
  <section className="dashboard-placeholder">
    ...
  </section>
)}
```

Replace that conditional rendering with:

```tsx
{activePage === "search" ? (
  <SearchPage
    initialSearch={historySelection}
    onSearchCompleted={setHistory}
  />
) : activePage === "history" ? (
  <SearchHistory
    history={history}
    onSearchAgain={handleSearchAgain}
    onDelete={handleDeleteHistory}
    onClear={handleClearHistory}
  />
) : activePage === "companies" ? (
  <CompaniesPage />
) : (
  <section className="dashboard-placeholder">
    <div className="placeholder-icon">
      <span>▦</span>
    </div>
    <h2>{pageTitles[activePage]} coming soon</h2>
    <p>This workspace section is under development.</p>
  </section>
)}
```

This preserves Search and Search History, while routing the Companies sidebar item to the new directory page. Settings remains a placeholder.

### Step 4 — Test it

Start your backend and frontend:

```bash
# Backend
uvicorn app.main:app --reload
```

```bash
# Frontend
npm run dev
```

Then click **Companies** in the sidebar.

You should see:
- Company Directory heading
- State and status filters
- Company records in a table
- Previous / Next pagination

**Tell me what happens when you click Companies.** If it works, we'll build the CSS next and give the directory a polished dashboard layout.

## You

[plugin:vite:import-analysis] Failed to resolve import "./CompaniesPage.css" from "src/pages/CompaniesPage.tsx". Does the file exist?

## ChatGPT

This error occurs because `CompaniesPage.tsx` imports a CSS file that we haven't created yet.

Let's create it.

### Step 1 — Create `src/pages/CompaniesPage.css`

Run from your frontend directory:

```bash
touch src/pages/CompaniesPage.css
```

### Step 2 — Add this CSS

<CodeBlock language="css" editable>
.companies-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
}

.companies-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.companies-toolbar h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  color: var(--text-primary, #172033);
}

.companies-toolbar p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-secondary, #64748b);
}

.directory-filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.directory-filters select {
  min-width: 155px;
  padding: 10px 12px;
  border: 1px solid #dce2ea;
  border-radius: 8px;
  background: #fff;
  color: #334155;
  font-size: 13px;
  outline: none;
}

.directory-filters select:focus {
  border-color: #64748b;
}

.directory-summary {
  font-size: 13px;
  color: #64748b;
}

.directory-table-wrapper {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
}

.directory-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

.directory-table th {
  padding: 14px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.directory-table td {
  padding: 15px 16px;
  border-bottom: 1px solid #f1f5f9;
  color: #475569;
  font-size: 13px;
}

.directory-table tbody tr:last-child td {
  border-bottom: none;
}

.directory-table tbody tr:hover {
  background: #fafbfc;
}

.directory-company-name {
  color: #172033;
  font-weight: 600;
}

.directory-old-name {
  margin-top: 4px;
  color: #94a3b8;
  font-size: 11px;
}

.directory-status {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 20px;
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
}

.directory-message,
.directory-error {
  padding: 40px 20px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
  text-align: center;
  color: #64748b;
  font-size: 14px;
}

.directory-error {
  color: #b91c1c;
}

.directory-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  color: #64748b;
  font-size: 13px;
}

.directory-pagination div {
  display: flex;
  gap: 8px;
}

.directory-pagination button {
  padding: 8px 14px;
  border: 1px solid #dce2ea;
  border-radius: 7px;
  background: #fff;
  color: #334155;
  font-size: 12px;
  cursor: pointer;
}

.directory-pagination button:hover:not(:disabled) {
  background: #f8fafc;
}

.directory-pagination button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 700px) {
  .companies-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .directory-filters {
    width: 100%;
  }

  .directory-filters select {
    flex: 1;
    min-width: 0;
  }
}
</CodeBlock>

### Step 3 — Refresh the browser

Your import should now resolve.

If the page loads, check whether:
1. Company records appear.
2. State filter works.
3. Status filter works.
4. Pagination loads the next page.

Tell me what you see. Next, we'll improve the directory with sorting and a company details view.

## You

all are working fine i have some ddoubts where the search history is saved are we using any caching techniques for loading all company details else directly taking from database

## ChatGPT

Good question. In FileSure, we currently have **three separate mechanisms to think about**: search history, search-result caching, and company directory retrieval.

Let's distinguish them.

## 1. Where is Search History saved?

Based on the implementation we built earlier, your Search History is saved in **browser localStorage**.

You have these functions:

```ts
getSearchHistory()
saveSearchHistory()
deleteSearchHistoryItem()
clearSearchHistory()
```

They are in your frontend `searchHistory` service.

That means:

- History survives browser refreshes.
- History is available when the same browser is reopened.
- It is not stored in PostgreSQL.
- Different browsers or devices do not share the same history.
- It is not automatically separated by authenticated user accounts.

For a production application with user accounts, we'd eventually move history to PostgreSQL and associate records with a user ID.

## 2. Are we caching company search results?

<badge color="success">Yes — implemented</badge>

Your search endpoint uses:

```python
cached_result = get_cached_search(cache_key)

if cached_result is not None:
    return cached_result

search_result = search_companies(...)

set_cached_search(cache_key, search_result)
```

So repeated identical searches can return cached results instead of querying PostgreSQL again.

We previously discussed a short TTL for this cache.

## 3. Are we caching the Company Directory?

<badge color="warning">Not yet</badge>

Your current directory flow is:

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} align="center">
    **React Companies Page**
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" />
  </box>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} align="center">
    **FastAPI `/directory` endpoint**
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" />
  </box>
  <box background="rgba(34,197,94,0.09)" radius="md" padding={3} align="center">
    **PostgreSQL — COUNT + SELECT**
  </box>
</box>

Every time you request a directory page or change a filter, the backend queries PostgreSQL.

However, notice something important: **we are not loading all 5,000 companies into React.**

Our SQL uses:

```sql
LIMIT %s OFFSET %s;
```

With a page size of 20, PostgreSQL returns only 20 records per request.

## 4. What caching architecture should FileSure use?

My recommendation:

| Data | Current storage | Recommendation |
|---|---|---|
| Search history | Browser localStorage | PostgreSQL when authentication exists |
| Search results | Backend cache | Keep |
| Directory pages | PostgreSQL directly | Add backend caching |
| Filter options | PostgreSQL directly | Cache for a longer period |
| Individual company details | Not implemented yet | Cache after implementing details API |

For the directory, I would use a **5-minute cache** initially.

For example:

- User A requests page 1 → PostgreSQL query → cache result.
- User B requests page 1 with identical filters → cache hit.
- User A requests page 2 → separate cache entry.
- User A selects Andhra Pradesh → different cache entry.

One important distinction: if your current cache is process-local, users share that cache within the same backend process. It is not automatically a separate cache per user. Redis would let multiple backend workers share cached results.

**My suggestion:** Let's implement directory caching next, reusing your existing cache architecture rather than introducing Redis unnecessarily. We should first inspect your existing `search_cache.py` so we can reuse its actual implementation and TTL settings.

## You

wont it be a waste for caching all companies data

## ChatGPT

Yes, caching the entire company database would be wasteful in many situations. But that's not what I recommend for FileSure.

There is an important difference between **caching all company records** and **caching frequently requested directory pages**.

## 1. Why shouldn't we cache all companies?

Suppose your database has 5,000 companies.

If we load all 5,000 records into cache:

- We consume memory unnecessarily.
- Many companies may never be requested.
- Database updates can make cached data stale.
- Cache invalidation becomes more complicated.
- We duplicate data that PostgreSQL already stores efficiently.

PostgreSQL should remain the source of truth.

## 2. What I recommend instead

Use **on-demand caching with a 5-minute TTL**.

Example:

<box border radius="lg" padding={3} gap={3}>
  **User requests page 1**
  <row align="center" gap={2}>
    <badge color="info">Cache MISS</badge>
    <text color="secondary" size="sm">Fetch 20 records from PostgreSQL</text>
  </row>
  <icon name="arrow-down" color="secondary" />
  <box background="rgba(34,197,94,0.08)" radius="md" padding={3}>
    **Cache page 1**

    <text color="secondary" size="xs">Store only the requested result for 5 minutes.</text>
  </box>
  <divider color="subtle"/>
  **Another user requests page 1**
  <row align="center" gap={2}>
    <badge color="success">Cache HIT</badge>
    <text color="secondary" size="sm">Return cached result</text>
  </row>
  <divider color="subtle"/>
  **User requests page 2**
  <row align="center" gap={2}>
    <badge color="info">Cache MISS</badge>
    <text color="secondary" size="sm">Fetch page 2 from PostgreSQL</text>
  </row>
</box>

The cache key would include:

```python
{
    "state": "Andhra Pradesh",
    "status": "Active",
    "page": 1,
    "limit": 20
}
```

Different filter combinations and pages get separate cache entries.

## 3. My recommendation for FileSure

| Data | Strategy |
|---|---|
| All company records | PostgreSQL only |
| Frequently requested directory pages | Cache on demand |
| Search results | Existing cache |
| State/status filter options | Cache |
| Individual company details | Cache on demand |

**One more optimization:** We could eventually use PostgreSQL indexes and query optimization so that even cache misses are fast.

My recommendation is to keep the directory uncached for now while we build its features. Once we measure actual query latency and traffic, we can cache only the frequently requested pages.

That avoids premature optimization and unnecessary memory consumption.

## You

why cant we communicate directly with postgres foe companies part

## ChatGPT

We absolutely can, and actually **that's what FileSure is already doing for the Companies Directory.**

I would prefer direct PostgreSQL queries over adding caching unnecessarily at this stage.

## How our current architecture works

When a user opens Companies:

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **React frontend**
    <text color="secondary" size="xs">CompaniesPage.tsx</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
    <text color="secondary" size="xs">HTTP request</text>
  </box>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **FastAPI backend**
    <text color="secondary" size="xs">/api/companies/directory</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
    <text color="secondary" size="xs">Parameterized SQL query</text>
  </box>
  <box background="rgba(34,197,94,0.08)" radius="md" padding={3} align="center">
    **PostgreSQL (Neon)**
    <text color="secondary" size="xs">Fetches requested records</text>
  </box>
</box>

We are not using Redis or another cache for this directory.

## Why not connect React directly to PostgreSQL?

Because it creates serious problems:

| Problem | Explanation |
|---|---|
| Security | Database credentials would be exposed to the browser. |
| Access control | Users could potentially execute unauthorized queries. |
| SQL injection | The frontend should not construct and execute database SQL. |
| Connection management | Every browser could create database connections. |
| Validation | Backend must validate pagination, filters and inputs. |

FastAPI acts as a secure middle layer.

## What I recommend for FileSure

Keep this architecture:

- **React:** UI, filters, pagination.
- **FastAPI:** API endpoints, validation and business logic.
- **PostgreSQL:** Source of truth for company records.
- **No directory cache initially.**
- **No Redis required for the directory currently.**

For example, when the user requests page 1:

```sql
SELECT
    company_number,
    name,
    state,
    incorporated,
    status,
    paid_up_capital_inr
FROM companies
ORDER BY name ASC
LIMIT 20 OFFSET 0;
```

PostgreSQL executes the query and FastAPI returns the records.

**My view:** For your current FileSure dataset, direct PostgreSQL communication through FastAPI is the right choice. Don't introduce caching just because an application might eventually need it. Measure performance first.

## You

what about rate limiters

## ChatGPT

Rate limiting is a good idea for FileSure, but it solves a **different problem from caching**.

- **Caching** reduces repeated database queries.
- **Rate limiting** prevents clients from making too many requests in a given time.

You can use direct PostgreSQL queries and rate limiting together without introducing Redis immediately.

## 1. Why FileSure needs rate limiting

Imagine 100 users access your Companies Directory.

Without rate limiting, one user could also write a script that sends 10,000 requests per minute.

This could:
- Consume database connections.
- Increase Neon database load.
- Slow down legitimate users.
- Increase database compute usage.
- Make your API vulnerable to abuse.

## 2. Where should we apply rate limiting?

I'd start with these limits as provisional values:

| Endpoint | Suggested limit |
|---|---:|
| `/companies/search` | 30 requests/minute |
| `/companies/directory` | 60 requests/minute |
| `/companies/filters` | 20 requests/minute |
| `/companies/{company_number}` | 60 requests/minute |

These are starting points, not universal limits. We can tune them after observing actual traffic.

## 3. How does it work?

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **Incoming API request**
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(245,158,11,0.09)" radius="md" padding={3} align="center">
    **Rate limiter**
    <text color="secondary" size="xs">Checks requests from the client within the time window.</text>
  </box>
  <grid columns={2} gap={2}>
    <grid-item>
      <box background="rgba(34,197,94,0.09)" radius="md" padding={2} align="center">
        <badge color="success">Allowed</badge>
        <text size="xs" color="secondary">Continue to FastAPI endpoint and PostgreSQL</text>
      </box>
    </grid-item>
    <grid-item>
      <box background="rgba(239,68,68,0.08)" radius="md" padding={2} align="center">
        <badge color="danger">Rejected</badge>
        <text size="xs" color="secondary">HTTP 429 Too Many Requests</text>
      </box>
    </grid-item>
  </grid>
</box>

## 4. Which technology should we use?

For FileSure:

| Approach | Suitable for |
|---|---|
| In-memory limiter | Development and single-process deployment |
| Redis-backed limiter | Multiple backend workers or multiple instances |
| API gateway limiter | Larger production deployments |

I recommend **SlowAPI** for your initial FastAPI implementation. It integrates with FastAPI and supports configurable rate limits.

One important distinction: an in-memory limiter has separate counters in separate worker processes. Redis-backed limiting shares counters across workers and instances.

## 5. My recommended FileSure architecture

- React + TypeScript
- FastAPI
- Neon PostgreSQL
- `pg_trgm` for fuzzy search
- Existing search cache
- Rate limiting for API protection
- Redis only when shared caching, distributed rate limiting, or background jobs justify it

**Let's implement rate limiting next**, starting with a global default limit and stricter limits for expensive search endpoints. We'll also make sure the configuration works with your existing FastAPI app rather than adding unnecessary infrastructure.

## You

if i use redis isnt it impress interviewer or it overkills

## ChatGPT

Honestly, **using Redis can impress an interviewer, but only if you have a genuine reason for using it and can explain the architecture.** Simply adding Redis to make the tech stack look bigger can actually work against you.

For FileSure, I'd avoid introducing Redis just for company directory caching.

## Where Redis makes sense in FileSure

| Use case | Redis value | My recommendation |
|---|---|---|
| Company directory | Stores repeated page results | Not necessary initially |
| Company search | Caches repeated queries | Useful if query volume justifies it |
| Rate limiting | Shared request counters | Good production use case |
| Background jobs | Queue and task coordination | Useful if processing becomes asynchronous |
| Search history | Fast temporary storage | PostgreSQL is more appropriate for persistent history |

## What would impress an interviewer?

Imagine they ask:

**"Why did you introduce Redis when PostgreSQL was already available?"**

Weak answer:
> I used Redis because it makes the application faster.

Strong answer:
> I used Redis for distributed rate limiting and shared caching. Since FastAPI can run multiple worker processes, an in-memory rate limiter would maintain separate counters per worker. Redis provides a shared counter store, allowing consistent rate limiting across workers. PostgreSQL remains the source of truth for company records.

The second answer demonstrates architectural understanding.

## My recommendation for FileSure

<badge color="success">Recommended architecture</badge>

| Component | Technology |
|---|---|
| Frontend | React + TypeScript |
| Backend | FastAPI |
| Database | Neon PostgreSQL |
| Fuzzy matching | `pg_trgm` |
| Rate limiting | SlowAPI initially |
| Distributed rate limiting | Redis when deploying multiple workers |
| Background processing | Celery + Redis if needed |

### One thing I want you to understand

Redis is not automatically better than PostgreSQL.

For example:
- 5,000 company records? PostgreSQL handles that comfortably with appropriate queries and indexes.
- Repeated expensive searches? Redis caching may help.
- Multiple FastAPI workers sharing rate limits? Redis is useful.
- Persistent company information? PostgreSQL.

**My verdict:** Don't add Redis just to impress interviewers. Build FileSure with PostgreSQL first, then introduce Redis for distributed rate limiting when you need it. That gives you a much stronger interview story because you can explain the actual engineering decision.

I'm happy to help implement Redis-backed rate limiting when we're ready to make that architectural upgrade.

## You

isnt redis like extra cost for only 600 companies

## ChatGPT

Yes. For only **600 companies, introducing Redis just for caching company data is unnecessary**. You're right to question it.

But there is an important distinction:

- **600 company records:** PostgreSQL can handle this very comfortably with basic indexing and pagination.
- **600 companies + thousands of users:** Redis might become useful depending on request volume and workload.

### Cost vs benefit

| Feature | PostgreSQL | Redis |
|---|---|---|
| Store 600 companies | Excellent | Unnecessary duplication |
| Filter companies | Excellent | Not needed |
| Pagination | Excellent | Not needed |
| Fuzzy company search | `pg_trgm` | Doesn't replace it |
| Rate limiting across workers | Not ideal | Useful |
| Frequently repeated expensive queries | Can handle them | Potentially useful |

### What I'd choose for FileSure

<badge color="success">Keep it simple</badge>

1. Neon PostgreSQL for all company records.
2. FastAPI for database communication.
3. `pg_trgm` for fuzzy matching.
4. Pagination to fetch only 20 records at a time.
5. SlowAPI for initial rate limiting.
6. No Redis for now.

You avoid:
- Another service to deploy.
- Additional infrastructure and possible costs.
- More configuration and maintenance.
- Unnecessary complexity.

**One important point:** Don't confuse a professional architecture with a complicated architecture. Knowing when *not* to introduce Redis is also a good engineering decision.

When FileSure grows and measurements show a need for Redis, we can introduce it then.

## You

so lets introduce ratelimiting

## ChatGPT

Let's introduce **rate limiting using SlowAPI**, without Redis. This will protect FileSure's API from excessive requests while keeping the architecture simple.

We'll implement it incrementally and test it before moving on.

## Our initial rate limits

These are starting limits that we can adjust after testing.

| Endpoint | Limit |
|---|---:|
| Company Search | 30 requests/minute |
| Company Directory | 60 requests/minute |
| Company Filters | 30 requests/minute |

We'll initially identify clients by IP address.

## Step 1 — Install SlowAPI

Since you're using Python with `uv`, run this from your FileSure backend project root:

```bash
uv add "slowapi==0.1.9"
```

This adds SlowAPI to your project dependencies with a pinned version.

**Why SlowAPI?**
- Integrates with FastAPI.
- Supports per-endpoint rate limits.
- Returns HTTP `429 Too Many Requests` when limits are exceeded.
- Uses in-memory storage by default, so no Redis server is required.

<text color="success" weight="medium" size="sm">No additional Redis infrastructure or service cost.</text>

## Step 2 — Show me your `app/main.py`

Before integrating the limiter, I want to see how your FastAPI application is initialized. SlowAPI needs to be registered with the application correctly.

Paste your current:

```text
app/main.py
```

I'll show you exactly where to add the limiter without disturbing your existing routers, middleware, or application configuration.

## You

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

## ChatGPT

Your `main.py` is clean. We can integrate SlowAPI without changing your existing CORS configuration or routes.

### Step 2 — Create a rate limiter module

Rather than defining the limiter inside `main.py`, let's keep it separate. This is cleaner and reusable as FileSure grows.

Create:

```text
app/core/rate_limiter.py
```

If `app/core` doesn't exist:

```bash
mkdir -p app/core
touch app/core/__init__.py
touch app/core/rate_limiter.py
```

Add this code to `rate_limiter.py`:

<CodeBlock language="python" editable>
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[],
    storage_uri="memory://",
)
</CodeBlock>

### Understanding this code

- `Limiter`: Creates our rate-limiting manager.
- `get_remote_address`: Identifies clients using their IP address.
- `default_limits=[]`: No global limit; we'll define limits individually on endpoints.
- `storage_uri="memory://"`: Stores request counters in application memory. No Redis required.

**Why separate this file?**

Later, both `companies.py` and other API route files can import the same limiter instance.

### Step 3 — Update `app/main.py`

Add these imports:

```python
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.rate_limiter import limiter
```

Immediately after creating your `FastAPI` application, add:

```python
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)
```

Your application initialization should now look like:

```python
app = FastAPI(
    title="FileSure API",
    version="1.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)
```

Keep the remaining CORS and router configuration unchanged.

**Stop here and tell me when you've updated both files.** Next, we'll apply individual limits to your search, directory, and filters endpoints.

One deployment note: this in-memory configuration is suitable for development or a single-process deployment. Multiple workers would have independent counters; we'll address that if your deployment needs shared limits.

## You

yeap

## ChatGPT

Great. Now let's apply rate limits to the actual endpoints.

## Step 4 — Update `app/api/routes/companies.py`

First, add this import:

```python
from app.core.rate_limiter import limiter
```

Next, we need to add `Request` to your FastAPI imports:

```python
from fastapi import APIRouter, HTTPException, Query, Request
```

### Apply limits to these three endpoints

**1. Company Search — 30 requests/minute**

Add `request: Request` to the function parameters and the decorator:

```python
@router.get(
    "/search",
    response_model=CompanySearchResponse,
)
@limiter.limit("30/minute")
def search_company_records(
    request: Request,
    # Keep your existing parameters below.
```

**2. Company Directory — 60 requests/minute**

```python
@router.get("/directory")
@limiter.limit("60/minute")
def company_directory(
    request: Request,
    # Keep your existing parameters below.
```

**3. Company Filters — 30 requests/minute**

```python
@router.get("/filters")
@limiter.limit("30/minute")
def get_company_filter_options(
    request: Request,
):
```

Keep all your existing function logic and parameters. Just add `request: Request` and the decorators.

### Why do we need `Request`?

SlowAPI needs the incoming HTTP request to identify the client IP and track its request count.

### Step 5 — Test it

Restart FastAPI:

```bash
uvicorn app.main:app --reload
```

Test your directory endpoint repeatedly:

```bash
for i in {1..65}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
  "http://127.0.0.1:8000/api/companies/directory"
done
```

Expected:
- First 60 requests: `200`
- Requests exceeding the limit: `429`

Note: The counter is shared across these endpoints only insofar as their configured limits and SlowAPI keying allow; in this setup, each endpoint's limit is tracked separately.

**One deployment caution:** If FileSure is behind a reverse proxy, configure trusted proxy handling before relying on client IP rate limits. Otherwise, clients may appear to share the proxy's IP.

Tell me if you encounter any errors.

## You

its took like 5 minutes (FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$ uv add "slowapi==0.1.9"
Resolved 63 packages in 3.82s
Prepared 3 packages in 368ms
Installed 4 packages in 8ms
 + deprecated==3.0.1
 + limits==5.8.0
 + slowapi==0.1.9
 + wrapt==2.5.2
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$ for i in {1..65}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
  "http://127.0.0.1:8000/api/companies/directory"
done
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
200
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$

## ChatGPT

I see why you're confused. All 65 requests returned `200`, but that doesn't necessarily mean SlowAPI is broken.

**The important detail is that our limit is 60 requests per minute, not 60 requests in total.**

If your test took approximately 5 minutes, the rate-limit window may have reset several times. That's why all requests could have succeeded.

### Let's verify it properly

Instead of sending 65 database requests, let's temporarily lower the directory limit to 3 requests per minute.

In `companies.py`, change:

```python
@limiter.limit("60/minute")
```

to:

```python
@limiter.limit("3/minute")
```

Restart FastAPI, then run:

```bash
for i in {1..6}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
  "http://127.0.0.1:8000/api/companies/directory"
done
```

Expected output, assuming all six requests happen within the same minute:

```text
200
200
200
429
429
429
```

<badge color="success">Expected result</badge> `429` means Too Many Requests.

After testing, restore:

```python
@limiter.limit("60/minute")
```

**One thing:** If you still get six `200` responses, send me your directory endpoint decorator and function signature from `companies.py`. We'll debug the integration rather than guessing.

## You

rateminiting is working but for 60 operations 4 to 5 minutes is nt it laggy

## ChatGPT

Yes, 4–5 minutes for 60 requests is relatively slow for a simple local API test. But **that doesn't mean rate limiting itself is causing the delay.**

Let's understand what is happening.

## 1. Why is your test taking 4–5 minutes?

Your command sends 60+ HTTP requests:

```bash
for i in {1..65}; do
  curl ...
done
```

Each `curl` starts a separate process and establishes a new HTTP connection.

Your directory endpoint also executes database queries:

1. `SELECT COUNT(*)`
2. `SELECT ... LIMIT ... OFFSET ...`

So you're repeatedly creating connections and querying PostgreSQL.

SlowAPI's in-memory rate limiter is generally very lightweight. It shouldn't take several seconds per request by itself.

## 2. Let's measure the actual API response time

Instead of guessing, run this:

```bash
time for i in {1..20}; do
  curl -s -o /dev/null \
  "http://127.0.0.1:8000/api/companies/directory"
done
```

This measures the total time for 20 requests.

Then measure one request:

```bash
curl -s -o /dev/null \
-w "HTTP: %{http_code} | Total: %{time_total}s\n" \
"http://127.0.0.1:8000/api/companies/directory"
```

## 3. What I want to distinguish

| Component | Expected overhead |
|---|---|
| SlowAPI in-memory check | Very small |
| Local HTTP request | Small |
| Neon PostgreSQL network latency | Can be significant |
| Database query execution | Depends on query and indexes |
| New `curl` process/connection | Adds overhead |

**Important:** Your local FastAPI server communicates with Neon over the network. The database round trip may be the biggest contributor.

## 4. My next recommendation

Let's benchmark the endpoint before optimizing anything.

Send me the output of the two commands above.

I want to identify whether the bottleneck is:
- Rate limiter
- HTTP connection overhead
- Neon database latency
- SQL query execution

We should optimize the actual bottleneck, not introduce Redis or caching just to make the benchmark faster.

## You

forget about ratelimiting its working fine im asking about scalability

## ChatGPT

Ah, understood. You're asking whether **FileSure will scale when many users access it simultaneously**, not whether the rate limiter is slow.

That's a much more important architectural question.

Let's look at your current architecture.

## 1. What happens when 100 users access FileSure?

Your current setup:

- React frontend
- FastAPI backend
- Neon PostgreSQL
- Connection pooling
- Pagination
- Rate limiting
- Search-result caching

Imagine 100 users opening the Companies Directory simultaneously.

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **100 users**
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **FastAPI**
    <text color="secondary" size="xs">Handles incoming requests concurrently</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(245,158,11,0.08)" radius="md" padding={3} align="center">
    **Connection pool**
    <text color="secondary" size="xs">Limits simultaneous database connections</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(34,197,94,0.08)" radius="md" padding={3} align="center">
    **Neon PostgreSQL**
    <text color="secondary" size="xs">Executes queries and returns paginated results</text>
  </box>
</box>

Not all 100 users need a separate database connection simultaneously. Requests wait for an available pooled connection.

## 2. Where could scalability problems occur?

| Component | Potential bottleneck | Solution |
|---|---|---|
| FastAPI | Too few workers | Multiple workers |
| Connection pool | Connections exhausted | Tune pool size |
| PostgreSQL | Slow queries | Indexing and query optimization |
| Neon | Connection limits | Pooling and appropriate compute |
| Rate limiter | Separate counters per worker | Redis when distributed limits are needed |
| Frontend | Too many requests | Debouncing and request cancellation |

## 3. Important: Your connection pool

You previously configured:

```python
db_pool_min_size = 2
db_pool_max_size = 10
```

This means one application process can maintain between 2 and 10 connections, depending on the pool implementation and usage.

Suppose 100 requests arrive simultaneously:

- Up to 10 can acquire connections from that pool at once.
- Other requests wait for a connection.
- When a connection is released, another request can use it.

This is not necessarily a problem. It is a way to protect your database.

But remember: if you run 4 FastAPI worker processes, each with its own pool of up to 10 connections, your application could potentially open 40 connections.

**Pool sizes must be considered across all workers, not just individually.**

## 4. What should we do for FileSure now?

My recommendation:

| Area | Decision |
|---|---|
| Database | Keep PostgreSQL |
| Directory | Direct database queries |
| Pagination | Keep 20 records/page |
| Redis | Don't introduce yet |
| Rate limiting | Keep SlowAPI |
| Connection pooling | Keep and monitor |
| Database indexes | Review query plans |
| FastAPI workers | Configure when deploying |

## 5. One thing I want to check before making scalability changes

Show me your current `database/connection.py`.

I want to inspect:
- How your connection pool is created.
- Whether connections are reused.
- Whether connections are properly returned.
- Whether pool limits are configured correctly.

**My goal is to make FileSure capable of handling 100–500 concurrent users without unnecessarily adding Redis, Celery, or other infrastructure.**

We should first understand the current architecture, then load-test it and scale based on actual bottlenecks.

## You

import psycopg
from psycopg.rows import dict_row

from settings.config import settings

def get_connection():
    """
    Create and return a PostgreSQL database connection.
    """

    return psycopg.connect(
        settings.neon_database_url,
        row_factory=dict_row,
        connect_timeout=10,
    )

## ChatGPT

Now I found something important in your current implementation.

**You're not actually using a connection pool in this file. You're creating a new PostgreSQL connection every time `get_connection()` is called.**

This is worth fixing before we focus on handling 100–500 concurrent users.

## 1. What's happening currently?

Your code:

```python
def get_connection():
    return psycopg.connect(
        settings.neon_database_url,
        row_factory=dict_row,
        connect_timeout=10,
    )
```

Every time a request executes:

```python
with get_connection() as conn:
```

It creates a new database connection.

For example, imagine 100 users request the directory simultaneously:

- FastAPI receives 100 requests.
- Each request attempts to establish a PostgreSQL connection.
- PostgreSQL has to handle those connection attempts.
- When requests finish, connections are closed.

This creates unnecessary connection overhead.

## 2. What should we use instead?

Use **Psycopg ConnectionPool**.

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **100 incoming requests**
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(245,158,11,0.09)" radius="md" padding={3} align="center">
    **Connection Pool**
    <title size="xl" color="default" tabularNums>10</title>
    <text color="secondary" size="xs">Maximum connections in this example</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary"/>
  </box>
  <box background="rgba(34,197,94,0.08)" radius="md" padding={3} align="center">
    **PostgreSQL**
    <text color="secondary" size="xs">Reuses established connections</text>
  </box>
  <caption>Requests wait for an available connection instead of creating unlimited new connections.</caption>
</box>

## 3. Step 1 — Install Psycopg connection pool

Run:

```bash
uv add "psycopg-pool==3.2.6"
```

This is compatible with Psycopg 3.

## 4. Step 2 — Before changing your connection code

I want to check your existing `settings/config.py`.

You previously showed these settings:

```python
db_pool_min_size: int = Field(default=2, ge=1)
db_pool_max_size: int = Field(default=10, ge=1)
```

But your connection module isn't using them.

Please paste your current `settings/config.py` database-related section.

We'll implement a proper reusable connection pool with:

- Minimum and maximum connections.
- Connection timeout.
- Proper connection reuse.
- Safe cleanup during application shutdown.
- Compatibility with your existing `with get_connection() as conn:` code.

**Important:** We won't blindly increase the pool size. Neon has connection limits, and we need to account for the number of FastAPI workers too.

## You

from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """Central application configuration."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application settings
    app_name: str = "FileSure"
    app_env: Literal["development", "testing", "production"] = "development"
    debug: bool = False

    # Database settings
    neon_database_url: str

    db_pool_min_size: int = Field(default=2, ge=1)
    db_pool_max_size: int = Field(default=10, ge=1)

    @field_validator("db_pool_max_size")
    @classmethod
    def validate_pool_size(cls, value: int, info):
        min_size = info.data.get("db_pool_min_size", 1)

        if value < min_size:
            raise ValueError(
                "DB_POOL_MAX_SIZE must be >= DB_POOL_MIN_SIZE"
            )

        return value
    
    ttl: int = Field(default=3600, ge=1, description="Cache TTL in seconds")

@lru_cache
def get_settings() -> Settings:
    """
    Load settings once and cache them.
    Subsequent calls reuse the same Settings instance.
    """
    return Settings()

settings = get_settings()

## ChatGPT

Perfect. Your `Settings` class is already prepared for connection pooling. We just haven't connected those settings to an actual pool.

Let's implement it properly.

## Step 1 — Install the connection pool package

Run:

```bash
uv add "psycopg-pool==3.2.6"
```

This is a separate package from `psycopg`.

## Step 2 — Replace `database/connection.py`

We'll use one shared pool for the application process.

Replace your existing file with:

<CodeBlock language="python" editable>
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from settings.config import settings

connection_pool = ConnectionPool(
    conninfo=settings.neon_database_url,
    min_size=settings.db_pool_min_size,
    max_size=settings.db_pool_max_size,
    timeout=10,
    kwargs={
        "row_factory": dict_row,
        "connect_timeout": 10,
    },
    open=False,
)

def open_database_pool() -> None:
    """Open the database connection pool."""
    connection_pool.open()

def close_database_pool() -> None:
    """Close all connections when the application shuts down."""
    connection_pool.close()

def get_connection():
    """
    Borrow a connection from the shared pool.

    The connection is returned to the pool when the
    context manager exits.
    """
    return connection_pool.connection()
</CodeBlock>

### Understand what's happening

**Previously:**

```python
psycopg.connect(...)
```

Every request created a new database connection.

**Now:**

```python
connection_pool.connection()
```

The application borrows an existing connection from the pool.

For example, with:

```env
DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
```

- The pool maintains at least 2 connections after opening.
- It can grow to 10 connections.
- Requests wait when all 10 connections are occupied.
- Connections return to the pool after use.

Your existing code:

```python
with get_connection() as conn:
    ...
```

can remain unchanged.

## Step 3 — Connect the pool lifecycle to FastAPI

In `app/main.py`, add:

```python
from contextlib import asynccontextmanager

from database.connection import (
    open_database_pool,
    close_database_pool,
)
```

Then change your FastAPI initialization to:

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    open_database_pool()

    try:
        yield
    finally:
        close_database_pool()

app = FastAPI(
    title="FileSure API",
    version="1.0.0",
    lifespan=lifespan,
)
```

Keep your existing rate limiter, CORS configuration and router registration.

This ensures:
- Database pool opens when FastAPI starts.
- Connections are reused while the application runs.
- Pool closes cleanly when FastAPI shuts down.

## Step 4 — Important scalability consideration

Your current settings allow 10 connections per application process.

| FastAPI workers | Maximum possible connections |
|---:|---:|
| 1 | 10 |
| 2 | 20 |
| 4 | 40 |
| 8 | 80 |

This is why we must consider Neon's connection limits before increasing workers or pool sizes.

Also, connection pooling doesn't mean 100 simultaneous database queries execute simultaneously. Requests beyond the pool capacity wait for a connection.

---

**Stop here after implementing these changes.**

Restart FastAPI and check whether your existing Company Search and Companies Directory still work.

Next, we'll inspect pool behaviour and measure actual database performance before deciding whether 10 connections are sufficient.

## You

Failed to load company directory. i want a clear message like too many request try after 1 min

## ChatGPT

That's a good UX improvement. Your backend rate limiter already returns HTTP `429`, but your frontend currently displays a generic error message.

Let's make it user-friendly.

## Step 1 — Update `src/services/directoryApi.ts`

Find this section:

```ts
if (!response.ok) {
  const errorData = await response.json().catch(() => null);

  throw new Error(
    errorData?.detail || "Failed to load company directory.",
  );
}
```

Replace it with:

```ts
if (response.status === 429) {
  throw new Error(
    "Too many requests. Please try again after 1 minute.",
  );
}

if (!response.ok) {
  const errorData = await response.json().catch(() => null);

  throw new Error(
    errorData?.detail || "Failed to load company directory.",
  );
}
```

## Step 2 — Update `src/pages/CompaniesPage.tsx`

You currently have:

```tsx
<div className="directory-error">{error}</div>
```

Replace it with:

```tsx
<div className="directory-error" role="alert">
  {error}
</div>
```

This makes the error accessible to screen readers as an alert.

## Step 3 — Expected behaviour

<box border radius="lg" padding={3} gap={2}>
  <row align="center" gap={2}>
    <icon name="alert-circle" color="danger" size="lg"/>
    **Request limit reached**
  </row>
  <text color="secondary" size="sm">Too many requests. Please try again after 1 minute.</text>
</box>

**One important improvement for later:** We can read the server's `Retry-After` header so the frontend displays the actual remaining wait time rather than always saying one minute.

For now, make these two changes and test again.

## You

.

## ChatGPT

What would you like to continue with? We can pick up from the FileSure scalability and database connection-pooling changes.

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)