# Build Company Search (2)

> Conversation link : https://chatgpt.com/c/6b2b8404-9d08-83ec-8f73-4a1f0fb4f015
> Model : GPT 6 mini
> Created : Dec 23, 2026, 1:49 PM
> Updated : Dec 24, 2026, 12:51 PM
> Messages : 23

## ChatGPT

If **100 users access FileSure at the same time**, your application can handle them without needing 100 database connections.

Let's understand what happens.

## 1. What happens when 100 users search?

Assume:
- 100 users open FileSure.
- All 100 perform a company search simultaneously.
- Your PostgreSQL connection pool has `min_size=2` and `max_size=10`.

<box border radius="lg" padding={3} gap={3}>
  **Request flow**
  <box background="rgba(59,130,246,0.10)" radius="md" padding={3} align="center">
    **100 users**

    <text color="secondary" size="xs">100 search requests</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} align="center">
    **FastAPI backend**

    <text color="secondary" size="xs">Receives and processes requests</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="rgba(245,158,11,0.10)" radius="md" padding={3} align="center">
    **PostgreSQL connection pool**

    <title size="2xl" color="default" tabularNums>10</title>
    <text color="secondary" size="xs">Maximum connections in this pool</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" size="lg"/>
  </box>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} align="center">
    **PostgreSQL database**

    <text color="secondary" size="xs">Executes queries and returns results</text>
  </box>
</box>

## 2. What happens to the 100 requests?

For example, imagine all 100 requests need the database at once.

| Requests | What happens |
|---|---|
| 1–10 | Can acquire a database connection |
| 11–100 | Wait for a connection to become available |
| When a query finishes | Its connection is returned to the pool |
| Next waiting request | Gets the available connection |

The waiting requests aren't automatically rejected. They wait, subject to your pool's timeout and the application's request timeout.

**Important:** `max_size=10` does not mean FileSure supports only 10 users. It means one connection pool can have up to 10 database connections.

## 3. What if 1,000 users access it?

You need to consider more than the database:

- **Frontend:** Can serve the website to many users.
- **FastAPI:** Must handle concurrent requests and have sufficient worker capacity.
- **PostgreSQL:** Needs efficient queries, indexes and appropriate connection pooling.
- **Infrastructure:** Must have enough CPU, RAM and network capacity.

For FileSure's 600-company dataset, PostgreSQL with indexed search should be quite manageable. You don't need Redis just because 100 or 1,000 people visit.

## 4. What I recommend for FileSure initially

Start with:

```env
DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
```

Then test with a load-testing tool such as Locust or k6. Measure:

- Requests per second.
- Average response time.
- 95th percentile response time.
- Failed requests.
- Database connection usage.
- CPU and memory usage.

One more important detail: if you run 4 FastAPI worker processes, each with a pool of 10, your application could potentially open **40 database connections**, not 10.

**The main idea:** You don't need one database connection per user. You need enough connections to serve database operations efficiently, while requests wait safely when all connections are busy.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$ python -m settings.config
Traceback (most recent call last):
  File "<frozen runpy>", line 198, in _run_module_as_main
  File "<frozen runpy>", line 88, in _run_code
  File "/home/user/GEN_AI_PROJECTS/FileSure/settings/config.py", line 53, in <module>
    settings = get_settings()
               ^^^^^^^^^^^^^^
  File "/home/user/GEN_AI_PROJECTS/FileSure/settings/config.py", line 50, in get_settings
    return Settings()
           ^^^^^^^^^^
  File "/home/user/GEN_AI_PROJECTS/FileSure/.venv/lib/python3.12/site-packages/pydantic_settings/main.py", line 292, in __init__
    super().__init__(**__pydantic_self__.__class__._settings_build_values(sources, init_kwargs))
  File "/home/user/GEN_AI_PROJECTS/FileSure/.venv/lib/python3.12/site-packages/pydantic/main.py", line 280, in __init__
    validated_self = self.__pydantic_validator__.validate_python(data, self_instance=self)
                     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
database_url
  Field required [type=missing, input_value={'neon_database_url': 'po...hannel_binding=require'}, input_type=dict]
    For further information visit https://errors.pydantic.dev/2.14/v/missing
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure$

## ChatGPT

The error is straightforward: **your Pydantic Settings class expects an environment variable named `DATABASE_URL`, but your `.env` file appears to contain `NEON_DATABASE_URL` instead.**

Look at this part of the error:

```text
database_url
  Field required
  input_value={'neon_database_url': 'postgresql://...'}
```

Pydantic successfully read `NEON_DATABASE_URL`, but it doesn't automatically know that this should be used for `database_url`.

## Option 1: Rename the variable in `.env` (simplest)

Open your `.env` file:

```bash
nano .env
```

Change:

```env
NEON_DATABASE_URL=postgresql://...
```

To:

```env
DATABASE_URL=postgresql://...
```

Save and run:

```bash
python -m settings.config
```

## Option 2: Keep `NEON_DATABASE_URL` and modify Python

If you prefer the Neon-specific name, modify your `Settings` class:

```python
from pydantic import Field, SecretStr

class Settings(BaseSettings):
    database_url: SecretStr = Field(validation_alias="NEON_DATABASE_URL")
```

Now Pydantic understands that:

- Python attribute: `settings.database_url`
- Environment variable: `NEON_DATABASE_URL`

You can continue accessing it as:

```python
settings.database_url.get_secret_value()
```

## Which should you choose?

I recommend **Option 1 (`DATABASE_URL`)**.

Why? Your application depends on PostgreSQL, not specifically Neon. If you move from Neon to another PostgreSQL provider later, you won't need to rename your environment variable.

**One security reminder:** Never commit `.env` or expose your actual Neon connection string on GitHub. Keep `.env` in `.gitignore` and commit only `.env.example`.

## You

now i need shchema for neon database

## ChatGPT

For FileSure, create a `companies` table in Neon PostgreSQL using your CSV's seven columns.

We'll use:
- `company_number` (CIN) as the **primary key**, because each legal company record needs a unique identifier.
- `TEXT` for company names.
- `DATE` for incorporation date.
- `BIGINT` for paid-up capital in INR, to store whole rupee amounts safely.
- Indexes for state, status, incorporation date and fuzzy name search.

## 1. SQL schema

Open your Neon project → **SQL Editor** → paste and execute this:

```sql
-- 1. Enable fuzzy text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Create companies table
CREATE TABLE IF NOT EXISTS companies (
    company_number VARCHAR(25) PRIMARY KEY,
    name TEXT NOT NULL,
    old_name TEXT,
    state VARCHAR(100) NOT NULL,
    incorporated DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    paid_up_capital_inr BIGINT
);

-- 3. Indexes for filters
CREATE INDEX IF NOT EXISTS idx_companies_state
ON companies(state);

CREATE INDEX IF NOT EXISTS idx_companies_status
ON companies(status);

CREATE INDEX IF NOT EXISTS idx_companies_incorporated
ON companies(incorporated);

-- 4. Indexes for fuzzy company-name search
CREATE INDEX IF NOT EXISTS idx_companies_name_trgm
ON companies USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_companies_old_name_trgm
ON companies USING GIN (old_name gin_trgm_ops);
```

Neon supports PostgreSQL extensions, but availability and permissions can vary by extension. If the `pg_trgm` command fails, check Neon's [PostgreSQL compatibility documentation](https://neon.com/docs/reference/compatibility). <Cite refs={["turn325344search0"]}/>

## 2. Understand the table structure

| Column | PostgreSQL type | Purpose |
|---|---|---|
| `company_number` | VARCHAR(25) | Unique CIN |
| `name` | TEXT | Current company name |
| `old_name` | TEXT | Previous company name |
| `state` | VARCHAR(100) | Registered state |
| `incorporated` | DATE | Registration date |
| `status` | VARCHAR(50) | Active, Strike Off, etc. |
| `paid_up_capital_inr` | BIGINT | Paid-up capital in rupees |

**Why is CIN the primary key?**

Two companies can have exactly the same name, but their CINs identify their individual legal records. So don't use company name as the primary key.

## 3. Verify that the table was created

Run:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';
```

Then inspect its columns:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'companies'
ORDER BY ordinal_position;
```

## 4. Test fuzzy search

Once you have imported your CSV data, try:

```sql
SELECT
    company_number,
    name,
    old_name,
    similarity(name, 'Aarohan Agro') AS score
FROM companies
WHERE
    name % 'Aarohan Agro'
    OR old_name % 'Aarohan Agro'
ORDER BY score DESC
LIMIT 10;
```

This uses PostgreSQL's trigram similarity search to find names that are similar, even when the search text isn't an exact match.

## 5. What your database architecture looks like

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.10)" radius="md" padding={3} width="100%" align="center">
    **React frontend**
    <text color="secondary" size="xs">Search, filters and results</text>
  </box>
  <icon name="arrow-down" color="secondary" size="lg"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **FastAPI backend**
    <text color="secondary" size="xs">Search logic, validation and pagination</text>
  </box>
  <icon name="arrow-down" color="secondary" size="lg"/>
  <box background="rgba(99,102,241,0.10)" radius="md" padding={3} width="100%" align="center">
    **Neon PostgreSQL**
    <text color="secondary" size="xs">companies table + indexes + pg_trgm</text>
  </box>
</box>

**Next step:** Create the schema first. Then we'll write a Python import script to load all 600 companies from your CSV into Neon, handling duplicates and invalid rows safely.

## You

we do that by using python only

## ChatGPT

Yes. We can create the entire Neon database schema **using Python only**, without manually running SQL in Neon's SQL Editor.

We'll use Python with `psycopg` to connect to Neon and execute the schema.

## 1. Install the dependency

Inside your FileSure virtual environment:

```bash
uv add "psycopg[binary,pool]>=3.2,<4"
```

## 2. Create the database setup file

Create:

```text
FileSure/
├── settings/
│   └── config.py
├── database/
│   ├── __init__.py
│   └── setup.py
├── .env
└── ...
```

Create `database/setup.py`:

<CodeBlock language="python" editable>
from psycopg import connect
from psycopg.conninfo import make_conninfo

from settings.config import settings

SCHEMA = """
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS companies (
    company_number VARCHAR(25) PRIMARY KEY,
    name TEXT NOT NULL,
    old_name TEXT,
    state VARCHAR(100) NOT NULL,
    incorporated DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    paid_up_capital_inr BIGINT
);

CREATE INDEX IF NOT EXISTS idx_companies_state
ON companies(state);

CREATE INDEX IF NOT EXISTS idx_companies_status
ON companies(status);

CREATE INDEX IF NOT EXISTS idx_companies_incorporated
ON companies(incorporated);

CREATE INDEX IF NOT EXISTS idx_companies_name_trgm
ON companies USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_companies_old_name_trgm
ON companies USING GIN (old_name gin_trgm_ops);
"""

def create_schema() -> None:
    database_url = settings.database_url.get_secret_value()

    try:
        with connect(
            database_url,
            connect_timeout=10,
            autocommit=False,
        ) as connection:
            with connection.cursor() as cursor:
                cursor.execute(SCHEMA)

        print("Database schema created successfully!")

    except Exception as exc:
        print(f"Database setup failed: {type(exc).__name__}: {exc}")
        raise

if __name__ == "__main__":
    create_schema()
</CodeBlock>

## 3. Check your `.env`

Make sure you have:

```env
DATABASE_URL=postgresql://username:password@your-neon-host/dbname?sslmode=require
```

Use your actual Neon connection string. Don't share it publicly.

## 4. Execute the Python file

From your project root:

```bash
python -m database.setup
```

Expected output:

```text
Database schema created successfully!
```

## 5. Verify using Python

Create `database/check.py`:

<CodeBlock language="python" editable>
from psycopg import connect
from settings.config import settings

def check_tables():
    with connect(settings.database_url.get_secret_value()) as conn:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public';
            """)

            for row in cursor.fetchall():
                print(row[0])

if __name__ == "__main__":
    check_tables()
</CodeBlock>

Run:

```bash
python -m database.check
```

You should see:

```text
companies
```

**One important distinction:** This creates the table and indexes; it does not yet import your CSV records.

Next, we'll build a separate Python data-import script that loads all 600 companies into Neon using batch insertion, with duplicate-CIN handling and validation.

## You

now give code to insert data into database using row wise or by using excel or csv duplicated data is not allowed

## ChatGPT

For FileSure, I recommend **CSV batch insertion using Python and Psycopg 3**.

You have around 600 company records, so there is no need to insert each row with a separate database connection or request.

We'll implement:

1. Read the CSV file row by row.
2. Validate each row.
3. Detect duplicate CINs inside the CSV.
4. Insert records in batches.
5. Reject records whose CIN already exists in Neon.
6. Roll back the entire import if an error occurs, so you don't end up with a partially imported dataset.

**Important:** We'll use `company_number` (CIN) to identify duplicates. Two different companies can legitimately have the same company name, so we must not reject them just because their names match.

## 1. Project structure

We'll create a separate import module:

```text
FileSure/
├── data/
│   └── companies.csv
├── database/
│   ├── __init__.py
│   ├── setup.py
│   └── import_companies.py
├── settings/
│   └── config.py
└── .env
```

## 2. Create `database/import_companies.py`

<CodeBlock language="python" editable>
import csv
from pathlib import Path
from datetime import date

from psycopg import connect
from psycopg.errors import UniqueViolation

from settings.config import settings

CSV_FILE = Path("data/companies.csv")
BATCH_SIZE = 100

REQUIRED_COLUMNS = {
    "company_number",
    "name",
    "old_name",
    "state",
    "incorporated",
    "status",
    "paid_up_capital_inr",
}

INSERT_QUERY = """
    INSERT INTO companies (
        company_number,
        name,
        old_name,
        state,
        incorporated,
        status,
        paid_up_capital_inr
    )
    VALUES (%s, %s, %s, %s, %s, %s, %s)
"""

def clean_text(value: str | None) -> str | None:
    """Remove unnecessary whitespace and convert empty values to None."""
    if value is None:
        return None

    value = value.strip()
    return value or None

def validate_row(row: dict, row_number: int) -> tuple:
    """Validate and convert a CSV row into database-compatible values."""

    company_number = clean_text(row.get("company_number"))
    name = clean_text(row.get("name"))
    old_name = clean_text(row.get("old_name"))
    state = clean_text(row.get("state"))
    incorporated = clean_text(row.get("incorporated"))
    status = clean_text(row.get("status"))
    capital = clean_text(row.get("paid_up_capital_inr"))

    # Required field validation
    required_values = {
        "company_number": company_number,
        "name": name,
        "state": state,
        "incorporated": incorporated,
        "status": status,
    }

    for field, value in required_values.items():
        if not value:
            raise ValueError(
                f"Row {row_number}: '{field}' cannot be empty."
            )

    # Normalize CIN
    company_number = company_number.upper()

    if len(company_number) > 25:
        raise ValueError(
            f"Row {row_number}: CIN exceeds 25 characters."
        )

    # Convert date string into Python date
    try:
        incorporated = date.fromisoformat(incorporated)
    except ValueError:
        raise ValueError(
            f"Row {row_number}: Invalid incorporation date."
        )

    # Convert capital into integer
    if capital is not None:
        try:
            capital = int(capital)
        except ValueError:
            raise ValueError(
                f"Row {row_number}: Invalid paid-up capital."
            )

        if capital < 0:
            raise ValueError(
                f"Row {row_number}: Capital cannot be negative."
            )

    return (
        company_number,
        name,
        old_name,
        state,
        incorporated,
        status,
        capital,
    )

def read_csv() -> list[tuple]:
    """Read CSV, validate rows and detect duplicate CINs."""

    if not CSV_FILE.exists():
        raise FileNotFoundError(f"CSV file not found: {CSV_FILE}")

    records = []
    seen_cins = set()

    with CSV_FILE.open(
        mode="r",
        encoding="utf-8-sig",
        newline="",
    ) as file:

        reader = csv.DictReader(file)

        if not reader.fieldnames:
            raise ValueError("CSV file is empty or has no header.")

        missing_columns = REQUIRED_COLUMNS - set(reader.fieldnames)

        if missing_columns:
            raise ValueError(
                f"Missing CSV columns: {sorted(missing_columns)}"
            )

        for row_number, row in enumerate(reader, start=2):

            if not any(clean_text(value) for value in row.values()):
                continue

            record = validate_row(row, row_number)

            company_number = record[0]

            # Detect duplicate CINs inside the CSV
            if company_number in seen_cins:
                raise ValueError(
                    f"Duplicate CIN found in CSV: {company_number} "
                    f"(row {row_number})"
                )

            seen_cins.add(company_number)
            records.append(record)

    if not records:
        raise ValueError("No valid company records found in CSV.")

    return records

def insert_companies(records: list[tuple]) -> None:
    """Insert records in batches inside one database transaction."""

    database_url = settings.database_url.get_secret_value()

    with connect(
        database_url,
        connect_timeout=10,
    ) as connection:

        with connection.cursor() as cursor:

            for start in range(0, len(records), BATCH_SIZE):
                batch = records[start:start + BATCH_SIZE]

                cursor.executemany(INSERT_QUERY, batch)

                print(
                    f"Inserted batch: "
                    f"{start + len(batch)}/{len(records)}"
                )

    # Connection context commits when everything succeeds.
    # If an insertion fails, the entire transaction rolls back.

def main() -> None:
    try:
        print("Reading and validating CSV...")

        records = read_csv()

        print(f"Validated {len(records)} company records.")

        print("Connecting to Neon PostgreSQL...")

        insert_companies(records)

        print("\nImport completed successfully!")
        print(f"Total companies inserted: {len(records)}")

    except UniqueViolation:
        print(
            "\nImport rejected: A CIN already exists in the database. "
            "No records from this import were committed."
        )
        raise

    except Exception as exc:
        print(f"\nImport failed: {type(exc).__name__}: {exc}")
        raise

if __name__ == "__main__":
    main()
</CodeBlock>

## 3. Run the import

From your project root:

```bash
python -m database.import_companies
```

Expected output:

```text
Reading and validating CSV...
Validated 600 company records.
Connecting to Neon PostgreSQL...
Inserted batch: 100/600
Inserted batch: 200/600
Inserted batch: 300/600
Inserted batch: 400/600
Inserted batch: 500/600
Inserted batch: 600/600

Import completed successfully!
Total companies inserted: 600
```

The numbers are illustrative; your actual CSV determines the count.

## 4. Verify the imported data using Python

Create `database/verify.py`:

<CodeBlock language="python" editable>
from psycopg import connect
from settings.config import settings

def verify_database():

    with connect(settings.database_url.get_secret_value()) as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                SELECT COUNT(*)
                FROM companies;
            """)

            total = cursor.fetchone()[0]
            print(f"Total companies: {total}")

            cursor.execute("""
                SELECT *
                FROM companies
                ORDER BY company_number
                LIMIT 5;
            """)

            print("\nSample records:")

            for company in cursor.fetchall():
                print(company)

if __name__ == "__main__":
    verify_database()
</CodeBlock>

Run:

```bash
python -m database.verify
```

## 5. How duplicate prevention works

| Situation | Result |
|---|---|
| Same CIN appears twice in CSV | <badge color="danger">Rejected</badge> |
| CIN already exists in Neon | <badge color="danger">Rejected</badge> |
| Same company name, different CIN | <badge color="success">Allowed</badge> |
| Different company names and CINs | <badge color="success">Allowed</badge> |
| Invalid date or capital | <badge color="danger">Rejected</badge> |

The primary key on `company_number` provides database-level duplicate protection, even if another application tries to insert the same CIN.

**Why batches of 100?**

Instead of sending 600 individual insertion operations, Python sends 6 batches of 100 records. This reduces database communication overhead.

Also, all batches run inside one transaction. If batch 5 fails, batches 1–4 are rolled back too.

**One important distinction:** This implementation uses CSV. If your source data is in Excel, we can support `.xlsx` using `openpyxl`, but there's no need to introduce another dependency when your dataset is already CSV.

Next, once this import succeeds, we'll implement the actual company search API: exact CIN → exact current name → exact previous name → fuzzy matching.

## You

why conver capital into int it can be decimal

## ChatGPT

Good question. Paid-up capital **can be decimal**, depending on how the source represents the amount.

I used `int` because your CSV's `paid_up_capital_inr` examples contain whole rupee values, such as `14200000`.

But if your dataset can contain values like:

```text
14200000.50
1500000.75
```

then converting them to `int` would lose the decimal portion.

## What should we use?

For monetary values, PostgreSQL's `NUMERIC` type is generally better than `FLOAT` or `DOUBLE PRECISION`.

| Type | Example | Suitable? |
|---|---|---|
| INTEGER | 14200000 | Whole numbers only |
| BIGINT | 14200000 | Large whole numbers |
| FLOAT | 14200000.50 | Approximate precision |
| NUMERIC(18,2) | 14200000.50 | Exact decimal precision |

## 1. Change your Neon schema

If you haven't imported any data yet, change:

```sql
paid_up_capital_inr BIGINT
```

to:

```sql
paid_up_capital_inr NUMERIC(18,2)
```

If the table already exists, run this Python migration:

```python
from psycopg import connect
from settings.config import settings

with connect(settings.database_url.get_secret_value()) as conn:
    with conn.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE companies
            ALTER COLUMN paid_up_capital_inr
            TYPE NUMERIC(18,2);
        """)

print("Capital column updated successfully.")
```

## 2. Change your Python import code

Instead of:

```python
capital = int(capital)
```

use Python's `Decimal`:

```python
from decimal import Decimal, InvalidOperation

if capital is not None:
    try:
        capital = Decimal(capital)
    except InvalidOperation:
        raise ValueError(
            f"Row {row_number}: Invalid paid-up capital."
        )

    if not capital.is_finite() or capital < 0:
        raise ValueError(
            f"Row {row_number}: Invalid paid-up capital."
        )

    if capital.as_tuple().exponent < -2:
        raise ValueError(
            f"Row {row_number}: Capital cannot have more than 2 decimal places."
        )
```

Psycopg supports Python `Decimal` values with PostgreSQL `NUMERIC` columns.

**My recommendation:** Use `NUMERIC(18,2)` for FileSure. It preserves monetary precision and avoids floating-point rounding errors. If your source guarantees whole rupees, `BIGINT` is also perfectly valid.

## You

def validate_row(row: dict, row_number: int) -> tuple:
    """Validate and convert a CSV row into database-compatible values."""

    company_number = clean_text(row.get("company_number"))
    name = clean_text(row.get("name"))
    old_name = clean_text(row.get("old_name"))
    state = clean_text(row.get("state"))
    incorporated = clean_text(row.get("incorporated"))
    status = clean_text(row.get("status"))
    capital = clean_text(row.get("paid_up_capital_inr"))

    # Required field validation
    required_values = {
        "company_number": company_number,
        "name": name,
        "state": state,
        "incorporated": incorporated,
        "status": status,
    }

    for field, value in required_values.items():
        if not value:
            raise ValueError(
                f"Row {row_number}: '{field}' cannot be empty."
            )

    # Normalize CIN
    company_number = company_number.upper()

    if len(company_number) > 25:
        raise ValueError(
            f"Row {row_number}: CIN exceeds 25 characters."
        )

    # Convert date string into Python date
    try:
        incorporated = date.fromisoformat(incorporated)
    except ValueError:
        raise ValueError(
            f"Row {row_number}: Invalid incorporation date."
        )

    # Convert capital into integer
    if capital is not None:
        try:
            capital = int(capital)
        except ValueError:
            raise ValueError(
                f"Row {row_number}: Invalid paid-up capital."
            )

        if capital < 0:
            raise ValueError(
                f"Row {row_number}: Capital cannot be negative."
            )

    return (
        company_number,
        name,
        old_name,
        state,
        incorporated,
        status,
        capital,
    )

def read_csv() -> list[tuple]:
    """Read CSV, validate rows and detect duplicate CINs."""

    if not CSV_FILE.exists():
        raise FileNotFoundError(f"CSV file not found: {CSV_FILE}")

    records = []
    seen_cins = set()

    with CSV_FILE.open(
        mode="r",
        encoding="utf-8-sig",
        newline="",
    ) as file:

        reader = csv.DictReader(file)

        if not reader.fieldnames:
            raise ValueError("CSV file is empty or has no header.")

        missing_columns = REQUIRED_COLUMNS - set(reader.fieldnames)

        if missing_columns:
            raise ValueError(
                f"Missing CSV columns: {sorted(missing_columns)}"
            )

        for row_number, row in enumerate(reader, start=2):

            if not any(clean_text(value) for value in row.values()):
                continue

            record = validate_row(row, row_number)

            company_number = record[0]

            # Detect duplicate CINs inside the CSV
            if company_number in seen_cins:
                raise ValueError(
                    f"Duplicate CIN found in CSV: {company_number} "
                    f"(row {row_number})"
                )

            seen_cins.add(company_number)
            records.append(record)

    if not records:
        raise ValueError("No valid company records found in CSV.")

    return records i do not want it to bel like this if in future admin want to upload more csv file how could it validae

## ChatGPT

You're thinking about the right design. Your current `validate_row()` is tightly coupled to the initial CSV import. If an admin uploads another CSV in the future, you shouldn't have to rewrite the validation logic.

For FileSure, we should build a **reusable CSV import pipeline**.

The idea is:

- Admin uploads any supported company CSV.
- The system checks its headers and file format.
- Every row passes through the same validation rules.
- Valid rows are checked against existing database records.
- Duplicate CINs are rejected.
- The admin receives a report showing which rows succeeded or failed.

Most importantly, validation should be independent of where the data comes from.

## 1. Recommended architecture

Separate the validation rules from the CSV-reading and database-insertion logic.

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.10)" padding={3} radius="md" width="100%" align="center">
    **Admin uploads CSV**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(59,130,246,0.10)" padding={3} radius="md" width="100%" align="center">
    **CSV reader**

    <text color="secondary" size="xs">Checks headers and reads rows</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" padding={3} radius="md" width="100%" align="center">
    **Company validator**

    <text color="secondary" size="xs">Reusable validation rules for every upload</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(245,158,11,0.10)" padding={3} radius="md" width="100%" align="center">
    **Duplicate checker**

    <text color="secondary" size="xs">Checks CSV duplicates and existing CINs</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" padding={3} radius="md" width="100%" align="center">
    **Neon PostgreSQL**
  </box>
</box>

## 2. Project structure

```text
FileSure/
├── app/
│   ├── schemas/
│   │   └── company.py
│   ├── services/
│   │   └── company_importer.py
│   └── database/
│       └── connection.py
├── data/
│   └── companies.csv
└── settings/
    └── config.py
```

## 3. Create reusable validation rules

Create `app/schemas/company.py`.

We'll use Pydantic because it can validate incoming data regardless of whether it comes from a CSV, Excel file, API request, or admin form.

<CodeBlock language="python" editable>
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

class CompanyRecord(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="ignore",
    )

    company_number: str = Field(min_length=1, max_length=25)
    name: str = Field(min_length=1)
    old_name: str | None = None
    state: str = Field(min_length=1, max_length=100)
    incorporated: date
    status: str = Field(min_length=1, max_length=50)

    paid_up_capital_inr: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=18,
        decimal_places=2,
    )

    @field_validator("company_number")
    @classmethod
    def normalize_cin(cls, value: str) -> str:
        return value.upper()

    @field_validator("old_name", mode="before")
    @classmethod
    def empty_old_name_to_none(cls, value):
        if value is None or (
            isinstance(value, str) and not value.strip()
        ):
            return None
        return value

    @field_validator("paid_up_capital_inr", mode="before")
    @classmethod
    def empty_capital_to_none(cls, value):
        if value is None or (
            isinstance(value, str) and not value.strip()
        ):
            return None
        return value
</CodeBlock>

Now the important part:

`CompanyRecord` doesn't know anything about CSV files.

You can reuse it for future Excel uploads or API requests.

For example:

```python
company = CompanyRecord(
    company_number="U67246MH2007PTC135483",
    name="Aarohan Agro Private Limited",
    old_name=None,
    state="Maharashtra",
    incorporated="2007-06-20",
    status="Active",
    paid_up_capital_inr="13900000.50",
)
```

Pydantic validates and converts the values into their appropriate Python types.

## 4. Create a reusable CSV importer

Create `app/services/company_importer.py`.

This importer will:
- Accept a CSV path.
- Validate the headers.
- Validate every row using `CompanyRecord`.
- Skip invalid rows and record their errors.
- Reject duplicate CINs within the uploaded file.
- Reject CINs already present in Neon.
- Insert valid, unique records.

<CodeBlock language="python" editable>
import csv
from pathlib import Path

from pydantic import ValidationError
from psycopg import connect

from app.schemas.company import CompanyRecord
from settings.config import settings

REQUIRED_COLUMNS = {
    "company_number",
    "name",
    "old_name",
    "state",
    "incorporated",
    "status",
    "paid_up_capital_inr",
}

INSERT_QUERY = """
    INSERT INTO companies (
        company_number,
        name,
        old_name,
        state,
        incorporated,
        status,
        paid_up_capital_inr
    )
    VALUES (%s, %s, %s, %s, %s, %s, %s)
    ON CONFLICT (company_number) DO NOTHING
    RETURNING company_number;
"""

def import_companies_csv(csv_path: Path) -> dict:

    report = {
        "total_rows": 0,
        "inserted": 0,
        "invalid": 0,
        "duplicates_in_file": 0,
        "already_exists": 0,
        "errors": [],
    }

    seen_cins = set()

    if not csv_path.is_file():
        raise FileNotFoundError(f"File not found: {csv_path}")

    with csv_path.open(
        "r",
        encoding="utf-8-sig",
        newline="",
    ) as file:

        reader = csv.DictReader(file)

        if not reader.fieldnames:
            raise ValueError("CSV file has no header.")

        # Normalize headers
        reader.fieldnames = [
            header.strip().lower() if header else ""
            for header in reader.fieldnames
        ]

        if len(reader.fieldnames) != len(set(reader.fieldnames)):
            raise ValueError("CSV contains duplicate column headers.")

        missing = REQUIRED_COLUMNS - set(reader.fieldnames)

        if missing:
            raise ValueError(
                f"Missing required columns: {sorted(missing)}"
            )

        with connect(
            settings.database_url.get_secret_value(),
            connect_timeout=10,
        ) as connection:

            with connection.cursor() as cursor:

                for row_number, row in enumerate(reader, start=2):

                    report["total_rows"] += 1

                    try:
                        # Validate row using reusable Pydantic model
                        company = CompanyRecord.model_validate(row)

                    except ValidationError as exc:
                        report["invalid"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "validation_error",
                            "details": exc.errors(
                                include_input=False
                            ),
                        })
                        continue

                    cin = company.company_number

                    # Duplicate within uploaded CSV
                    if cin in seen_cins:
                        report["duplicates_in_file"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "duplicate_in_file",
                            "company_number": cin,
                        })
                        continue

                    seen_cins.add(cin)

                    # Insert into Neon
                    cursor.execute(
                        INSERT_QUERY,
                        (
                            company.company_number,
                            company.name,
                            company.old_name,
                            company.state,
                            company.incorporated,
                            company.status,
                            company.paid_up_capital_inr,
                        ),
                    )

                    result = cursor.fetchone()

                    if result:
                        report["inserted"] += 1
                    else:
                        report["already_exists"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "already_exists",
                            "company_number": cin,
                        })

    return report

if __name__ == "__main__":

    result = import_companies_csv(
        Path("data/companies.csv")
    )

    print("\nIMPORT REPORT")
    print("-------------------------")

    for key, value in result.items():
        if key != "errors":
            print(f"{key}: {value}")

    print("\nERROR DETAILS:")

    for error in result["errors"]:
        print(error)
</CodeBlock>

## 5. What happens when an admin uploads a new CSV?

Imagine the database already contains 600 companies.

The admin uploads another CSV containing 100 rows.

| Situation | Count | Action |
|---|---:|---|
| New valid companies | 70 | Insert |
| CIN already in database | 15 | Skip |
| Duplicate CIN in uploaded CSV | 5 | Skip |
| Invalid rows | 10 | Skip |
| **Total** | **100** | |

The admin receives a report showing what happened.

One useful feature is `ON CONFLICT (company_number) DO NOTHING`.

This is important because duplicate checking happens at the database level. Even if two admins upload the same CIN simultaneously, the primary key prevents duplicate records.

The code also uses one transaction for the upload. If a database error occurs, the transaction rolls back rather than leaving a partially completed import. Row validation errors and duplicates, however, are handled individually so the other valid rows can still be inserted.

## 6. One important production consideration

For now, we're using a CSV importer. Later, when you build the admin upload API, you can reuse the same `CompanyRecord` validator and importer logic.

You won't need to rewrite your validation rules.

**My recommendation:** Understand these three responsibilities separately:

- `CompanyRecord` → Is this company data valid?
- `import_companies_csv()` → Can I read and process this uploaded file?
- PostgreSQL → Is this CIN already stored?

That separation is what makes the import feature maintainable as FileSure grows.

## You

next

## ChatGPT

Next, let's **connect the importer to Neon and test the initial 600-company dataset** before building the admin upload API.

We should verify that the data is correct before moving to search functionality.

## Step 1. Run the importer

From your FileSure project root:

```bash
python -m app.services.company_importer
```

You should get an import report similar to:

```text
IMPORT REPORT
-------------------------
total_rows: 600
inserted: 600
invalid: 0
duplicates_in_file: 0
already_exists: 0
```

These numbers are illustrative; your actual dataset may differ.

## Step 2. Verify the database

Create `app/database/verify.py`:

<CodeBlock language="python" editable>
from psycopg import connect
from settings.config import settings

def verify_database():

    with connect(settings.database_url.get_secret_value()) as conn:
        with conn.cursor() as cursor:

            # Total records
            cursor.execute("SELECT COUNT(*) FROM companies")
            print("Total companies:", cursor.fetchone()[0])

            # Duplicate CIN check
            cursor.execute("""
                SELECT company_number, COUNT(*)
                FROM companies
                GROUP BY company_number
                HAVING COUNT(*) > 1;
            """)

            duplicates = cursor.fetchall()
            print("Duplicate CINs:", duplicates)

            # Company status distribution
            cursor.execute("""
                SELECT status, COUNT(*)
                FROM companies
                GROUP BY status
                ORDER BY COUNT(*) DESC;
            """)

            print("\nCompany status distribution:")

            for status, count in cursor.fetchall():
                print(f"{status}: {count}")

            # Sample records
            cursor.execute("""
                SELECT company_number, name, state, status
                FROM companies
                LIMIT 5;
            """)

            print("\nSample companies:")

            for company in cursor.fetchall():
                print(company)

if __name__ == "__main__":
    verify_database()
</CodeBlock>

Run:

```bash
python -m app.database.verify
```

## Step 3. Understand what we have completed

<list connector="solid" marker="number" gap={2}>
  <list-item>
    **Database schema**

    Companies table, primary key and indexes.
  </list-item>
  <list-item>
    **Reusable validation**

    Pydantic validates company records independently of CSV.
  </list-item>
  <list-item>
    **CSV importer**

    Processes records, rejects duplicates and reports errors.
  </list-item>
  <list-item>
    **Database verification**

    Confirms the imported records and checks data integrity.
  </list-item>
</list>

## What comes next?

After verifying the import, we'll build the **FastAPI admin CSV upload endpoint**:

`POST /api/admin/companies/upload`

It will accept an uploaded CSV file, call the reusable importer, and return an import report as JSON.

**First, run the importer and share its output.** We'll fix any issues before moving to the API.

## You

by using fuse.js give code to&#x20;

People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

- Find companies by name, old name or company number, even with a spelling mistake
- Show enough to tell two similar companies apart
- Filter by state and status
- Make it clear when nothing matches, and what to try next

first it need to check exact name next similarity use hybrid search fuse.js query in neon db&#x20;

i have a doubt foe every user it searches in neon db i think it would be a slow approach

## ChatGPT

Yes. For FileSure, I recommend **hybrid search: exact matching first, followed by Fuse.js fuzzy matching**.

And your concern about Neon is valid: if every keystroke sends a request to Neon, you're doing unnecessary database work.

But there's an important distinction:

**Fuse.js does not run inside Neon PostgreSQL.** Fuse.js is a JavaScript search library that runs in your frontend (browser). We can use Neon to retrieve the 600 companies once, then Fuse.js searches that data locally.

## 1. Recommended architecture for FileSure

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.10)" radius="md" padding={3} width="100%" align="center">
    **Neon PostgreSQL**

    <text color="secondary" size="xs">Stores all 600 companies</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **FastAPI: GET /api/companies**

    <text color="secondary" size="xs">Fetches the company list</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(99,102,241,0.10)" radius="md" padding={3} width="100%" align="center">
    **Frontend receives 600 companies once**

    <text color="secondary" size="xs">Keeps the list in browser memory</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(245,158,11,0.10)" radius="md" padding={3} width="100%" align="center">
    **Hybrid search with Fuse.js**

    <text color="secondary" size="xs">Exact CIN → exact current name → exact old name → fuzzy search</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **Search results + filters**

    <text color="secondary" size="xs">State, status and company details</text>
  </box>
</box>

### Does every user search Neon?

No. With this architecture:

| Action | Database request? |
|---|---|
| User opens search page | Yes, fetch company list |
| User types `Aarohan` | No |
| User types `Aarohan Agro` | No |
| User changes state filter | No |
| User changes status filter | No |
| User selects another company | No |

For 600 records, this is a practical approach. If the dataset grows significantly, we can switch to server-side search without changing the overall search experience.

## 2. Backend: fetch companies from Neon

Create `app/routes/companies.py`.

This endpoint reads the company list from Neon. It doesn't perform fuzzy search; its job is to provide the data to the frontend.

<CodeBlock language="python" editable>
from decimal import Decimal

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from psycopg import connect
from psycopg.rows import dict_row

from settings.config import settings

router = APIRouter(prefix="/api/companies", tags=["Companies"])

class CompanyResponse(BaseModel):
    company_number: str
    name: str
    old_name: str | None
    state: str
    incorporated: str
    status: str
    paid_up_capital_inr: Decimal | None

@router.get("", response_model=list[CompanyResponse])
def get_companies(response: Response):

    query = """
        SELECT
            company_number,
            name,
            old_name,
            state,
            incorporated::text AS incorporated,
            status,
            paid_up_capital_inr
        FROM companies
        ORDER BY name;
    """

    try:
        with connect(
            settings.database_url.get_secret_value(),
            connect_timeout=10,
            row_factory=dict_row,
        ) as connection:

            with connection.cursor() as cursor:
                cursor.execute(query)
                companies = cursor.fetchall()

        # Allow browsers/proxies to cache this relatively static dataset.
        response.headers["Cache-Control"] = "public, max-age=300"

        return companies

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve companies.",
        ) from exc
</CodeBlock>

Register the router in your `main.py`:

```python
from app.routes.companies import router as companies_router

app.include_router(companies_router)
```

Now test:

```text
GET http://localhost:8000/api/companies
```

You should receive a JSON array containing the company records.

## 3. Frontend: install Fuse.js

Inside your React frontend directory:

```bash
npm install fuse.js@7.1.0
```

## 4. Build the hybrid search component

Create `src/components/CompanySearch.tsx`.

The search priority will be:

1. Exact CIN.
2. Exact current company name.
3. Exact previous company name.
4. Fuzzy match using Fuse.js.

<CodeBlock language="tsx" editable>
import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";

interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: string | null;
}

interface SearchResult {
  company: Company;
  matchType: string;
  score: number;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^a-z0-9]/g, "");
}

export default function CompanySearch() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [query, setQuery] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch companies once when the page loads.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCompanies() {
      try {
        const response = await fetch("/api/companies", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load companies.");
        }

        const data: Company[] = await response.json();
        setCompanies(data);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCompanies();

    return () => controller.abort();
  }, []);

  // Build Fuse index once when company data changes.
  const fuse = useMemo(() => {
    return new Fuse(companies, {
      keys: [
        { name: "name", weight: 0.55 },
        { name: "old_name", weight: 0.30 },
        { name: "company_number", weight: 0.15 },
      ],
      threshold: 0.35,
      ignoreLocation: true,
      includeScore: true,
      minMatchCharLength: 2,
    });
  }, [companies]);

  // Unique filter options.
  const states = useMemo(
    () => [...new Set(companies.map(c => c.state))].sort(),
    [companies]
  );

  const statuses = useMemo(
    () => [...new Set(companies.map(c => c.status))].sort(),
    [companies]
  );

  // Hybrid search: exact matches first, then fuzzy matches.
  const results = useMemo((): SearchResult[] => {
    const normalizedQuery = normalize(query.trim());

    let matched: SearchResult[] = [];

    if (!normalizedQuery) {
      matched = companies.map(company => ({
        company,
        matchType: "Company",
        score: 1,
      }));
    } else {
      const exactCin: SearchResult[] = [];
      const exactName: SearchResult[] = [];
      const exactOldName: SearchResult[] = [];

      for (const company of companies) {
        if (normalize(company.company_number) === normalizedQuery) {
          exactCin.push({
            company,
            matchType: "Exact CIN",
            score: 0,
          });
        } else if (normalize(company.name) === normalizedQuery) {
          exactName.push({
            company,
            matchType: "Exact name",
            score: 0,
          });
        } else if (
          company.old_name &&
          normalize(company.old_name) === normalizedQuery
        ) {
          exactOldName.push({
            company,
            matchType: "Exact previous name",
            score: 0,
          });
        }
      }

      // Exact matches have priority over fuzzy matches.
      const exactMatches = [
        ...exactCin,
        ...exactName,
        ...exactOldName,
      ];

      const exactCins = new Set(
        exactMatches.map(item => item.company.company_number)
      );

      const fuzzyMatches = fuse.search(query.trim()).map(result => ({
        company: result.item,
        matchType: "Similar match",
        score: result.score ?? 1,
      }));

      const uniqueFuzzyMatches = fuzzyMatches.filter(
        item => !exactCins.has(item.company.company_number)
      );

      matched = [...exactMatches, ...uniqueFuzzyMatches];
    }

    // Apply state and status filters.
    return matched.filter(({ company }) => {
      const stateMatches =
        !selectedState || company.state === selectedState;

      const statusMatches =
        !selectedStatus || company.status === selectedStatus;

      return stateMatches && statusMatches;
    });
  }, [
    query,
    companies,
    fuse,
    selectedState,
    selectedStatus,
  ]);

  if (loading) {
    return <p>Loading companies...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">
        Company Search
      </h1>

      <p className="mt-2 text-gray-500">
        Search by company name, previous name or CIN.
      </p>

      {/* Search input */}
      <input
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Try Aarohan Agro, an old name or CIN..."
        className="mt-6 w-full rounded-lg border p-3"
      />

      {/* Filters */}
      <div className="mt-4 flex flex-wrap gap-3">
        <select
          value={selectedState}
          onChange={event => setSelectedState(event.target.value)}
          className="rounded-lg border p-2"
        >
          <option value="">All states</option>

          {states.map(state => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={event => setSelectedStatus(event.target.value)}
          className="rounded-lg border p-2"
        >
          <option value="">All statuses</option>

          {statuses.map(status => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button
          onClick={() => {
            setQuery("");
            setSelectedState("");
            setSelectedStatus("");
          }}
          className="rounded-lg border px-4 py-2"
        >
          Clear filters
        </button>
      </div>

      {/* Result count */}
      <p className="my-5 text-sm text-gray-500">
        {results.length} matching companies
      </p>

      {/* Results */}
      {results.length > 0 ? (
        <div className="space-y-3">
          {results.slice(0, 50).map(({ company, matchType }) => (
            <article
              key={company.company_number}
              className="rounded-xl border p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold text-lg">
                  {company.name}
                </h2>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                  {matchType}
                </span>
              </div>

              {company.old_name && (
                <p className="mt-1 text-sm text-gray-500">
                  Previously: {company.old_name}
                </p>
              )}

              <p className="mt-3 text-sm">
                <strong>CIN:</strong> {company.company_number}
              </p>

              <div className="mt-2 grid grid-cols-1 gap-2 text-sm text-gray-600 sm:grid-cols-2">
                <p><strong>State:</strong> {company.state}</p>
                <p><strong>Status:</strong> {company.status}</p>
                <p><strong>Incorporated:</strong> {company.incorporated}</p>
                <p>
                  <strong>Paid-up capital:</strong>{" "}
                  {company.paid_up_capital_inr == null
                    ? "Not available"
                    : `₹${Number(company.paid_up_capital_inr).toLocaleString("en-IN")}`}
                </p>
              </div>
            </article>
          ))}

          {results.length > 50 && (
            <p className="text-center text-sm text-gray-500">
              Showing 50 of {results.length} results.
              Refine your search to narrow them down.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <h2 className="font-semibold text-lg">
            No companies found
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Try checking the spelling, searching by CIN or previous
            company name, or removing one of your filters.
          </p>

          <button
            onClick={() => {
              setQuery("");
              setSelectedState("");
              setSelectedStatus("");
            }}
            className="mt-4 rounded-lg bg-black px-4 py-2 text-white"
          >
            Clear search and filters
          </button>
        </div>
      )}
    </main>
  );
}
</CodeBlock>

Add the component to your `App.tsx`:

```tsx
import CompanySearch from "./components/CompanySearch";

function App() {
  return <CompanySearch />;
}

export default App;
```

## 5. Configure Vite proxy

During development, your frontend usually runs on port `5173` and FastAPI on `8000`.

In `vite.config.ts`, configure the proxy so `/api` requests reach FastAPI:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
```

Start both applications:

```bash
# Terminal 1: Backend
uvicorn main:app --reload --port 8000
```

```bash
# Terminal 2: Frontend
npm run dev
```

Open `http://localhost:5173`.

## 6. How the hybrid search works

Suppose your database contains:

| Company name | Old name | CIN |
|---|---|---|
| Aarohan Agro Private Limited | — | CIN001 |
| Aarohan Agro India Limited | — | CIN002 |
| Bluepeak Infra India Limited | — | CIN003 |
| Quillon Agro India Limited | Everline Foods Pvt Ltd | CIN004 |

Try these searches:

| Search query | Expected behaviour |
|---|---|
| `CIN001` | Exact CIN |
| `Aarohan Agro Private Limited` | Exact current name |
| `Everline Foods Pvt Ltd` | Exact previous name |
| `Aarohan Agroo` | Fuzzy name match |
| `Bluepek Infra` | Fuzzy name match |
| `CIN00` | Potential fuzzy CIN matches |

Notice that the two Aarohan companies are displayed separately. Their CIN, state, incorporation date and status help users distinguish them.

## 7. One performance consideration

Our implementation downloads all 600 records when the search page loads.

That means:

- Each browser loads the company dataset once when it opens the page.
- Typing doesn't generate database queries.
- Fuse builds its search index in browser memory.
- Changing filters doesn't generate database queries.
- The browser can cache the API response for five minutes.

For your current 600-company dataset, this is a sensible design.

If the dataset grows to 100,000 companies, we'll reconsider this approach and move fuzzy search to PostgreSQL or a dedicated search service.

**One limitation to understand:** Fuse.js is approximate text matching, not a full language-aware search engine. We'll tune its threshold and field weights against your actual dataset, especially for CIN typos and similar company names.

---

**Next:** Let's test this against your actual 600 companies, particularly typo searches, old-name searches and duplicate company names. We should tune the search ranking based on real examples rather than assuming the default Fuse settings are perfect.

## You

if companies  like 5000 loading it into browser wont it be waste of memory

## ChatGPT

Yes, that's a valid concern. But **5,000 company records are generally not too much for a modern browser** if the records are relatively small. However, we should design FileSure so it doesn't need to download the entire database.

There are two approaches.

## 1. Load all companies into the browser

<badge color="success">Simple approach</badge>

- Fetch all 5,000 companies once.
- Keep them in browser memory.
- Fuse.js performs fuzzy search locally.
- No Neon requests while typing.

The disadvantage is that every user downloads the entire dataset, even if they only search for one company.

## 2. Server-side hybrid search

<badge color="success">My recommendation for FileSure</badge>

Instead of downloading all companies, send the search query to FastAPI. FastAPI searches Neon and returns only the best matches.

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.10)" radius="md" padding={3} width="100%" align="center">
    **User types company name**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **Frontend**

    <text color="secondary" size="xs">Debounce: wait 300 ms after typing stops</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(99,102,241,0.10)" radius="md" padding={3} width="100%" align="center">
    **FastAPI**

    <text color="secondary" size="xs">Receives query and filters</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(245,158,11,0.10)" radius="md" padding={3} width="100%" align="center">
    **Neon PostgreSQL**

    <text color="secondary" size="xs">Exact match first, then pg_trgm similarity</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **Return top 20 companies**
  </box>
</box>

For this architecture, you don't need Fuse.js because PostgreSQL's `pg_trgm` extension can perform fuzzy matching on the server.

## 3. What happens with 5,000 companies?

| Metric | Browser approach | Server-side approach |
|---|---|---|
| Initial download | All 5,000 | No full dataset |
| Search execution | Browser | PostgreSQL |
| Memory usage | Stores all records | Stores returned results |
| Search requests | None while typing | Debounced requests |
| Scaling to larger datasets | Less suitable | More suitable |

## 4. How do we avoid querying Neon on every keystroke?

Use **debouncing**.

For example, a user types:

`Aarohan Agro`

Without debouncing:

- A
- Aa
- Aar
- Aaro
- Aaroh
- Aarohan
- ...

Potentially 12 database requests.

With a 300 ms debounce, the frontend waits until the user stops typing before sending the request.

You should also:
- Ignore queries shorter than 2 characters.
- Cancel previous requests when a new query is submitted.
- Add pagination or a result limit.
- Cache repeated searches when useful.

## 5. My recommendation

For FileSure, I would choose:

- React + TypeScript frontend.
- FastAPI backend.
- Neon PostgreSQL.
- `pg_trgm` for fuzzy matching.
- Exact CIN → exact current name → exact old name → fuzzy matching.
- Debouncing + pagination.
- No Redis initially.

**One important point:** Don't use Fuse.js and PostgreSQL fuzzy search together unnecessarily. They solve the same fuzzy-matching problem in different places.

Since your requirement specifically includes typo-tolerant search over company names, previous names and CINs, I recommend implementing the search in PostgreSQL. It keeps the browser lightweight and makes the search logic consistent for every user.

We can still use Fuse.js later if we deliberately choose client-side search for a small, downloaded dataset.

## You

For FileSure, I would choose:

- React + TypeScript frontend.
- FastAPI backend.
- Neon PostgreSQL.
- `pg_trgm` for fuzzy matching.
- Exact CIN → exact current name → exact old name → fuzzy matching.
- Debouncing + pagination.
- No Redis initially. follow this

## ChatGPT

Great. We'll follow this architecture for FileSure. **Search will happen in Neon through FastAPI, not in the browser.** We won't use Fuse.js or download all company records into the frontend.

Our search pipeline will be:

1. Exact CIN match.
2. Exact current company name.
3. Exact previous company name.
4. Fuzzy current-name and previous-name matching.
5. Apply state and status filters.
6. Return paginated results.

We'll build it step by step, keeping the search logic separate from the API route.

## Step 1. Backend search architecture

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.10)" radius="md" padding={3} width="100%" align="center">
    **React search page**
    <text color="secondary" size="xs">Query + state + status + page</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **FastAPI**
    <text color="secondary" size="xs">Validation + search service</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(99,102,241,0.10)" radius="md" padding={3} width="100%" align="center">
    **Neon PostgreSQL**
    <text color="secondary" size="xs">Exact matching + pg_trgm fuzzy matching</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align="center">
    **Paginated search response**
    <text color="secondary" size="xs">20 results per page</text>
  </box>
</box>

## Step 2. Check your database indexes

You already created the `pg_trgm` extension and indexes. Verify them before implementing search.

Run this Python command using your existing database connection:

Create `scripts/check_indexes.py`:

```python
from psycopg import connect
from settings.config import settings

def check_indexes():
    query = """
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'companies'
        ORDER BY indexname;
    """

    with connect(settings.database_url.get_secret_value()) as conn:
        with conn.cursor() as cursor:
            cursor.execute(query)

            indexes = cursor.fetchall()

            for name, definition in indexes:
                print(f"\n{name}")
                print(definition)

    if not indexes:
        print("No indexes found.")

if __name__ == "__main__":
    check_indexes()
```

Run:

```bash
python -m scripts.check_indexes
```

You should find these indexes:

- `companies_pkey` — unique CIN protection.
- `idx_companies_state` — state filtering.
- `idx_companies_status` — status filtering.
- `idx_companies_name_trgm` — fuzzy current-name search.
- `idx_companies_old_name_trgm` — fuzzy previous-name search.

## Step 3. Backend files we'll build

Once the indexes are verified, our search implementation will use this structure:

```text
app/
├── schemas/
│   ├── company.py
│   └── search.py
├── services/
│   └── company_search.py
├── routes/
│   └── companies.py
└── main.py
```

We'll keep three responsibilities separate:

| File | Responsibility |
|---|---|
| `schemas/search.py` | Validate search query, filters and pagination |
| `services/company_search.py` | Execute hybrid PostgreSQL search |
| `routes/companies.py` | Expose the FastAPI endpoint |

Our endpoint will eventually look like:

```text
GET /api/companies/search?q=aarohan&state=Maharashtra&status=Active&page=1&limit=20
```

It will return only 20 matching records, together with total results and pagination metadata.

**Run the index verification first and share the output.** Then we'll implement the PostgreSQL hybrid search query, including typo-tolerant CIN matching.

## You

next

## ChatGPT

Next, we'll build the **server-side company search service** in FastAPI.

The search will follow the order we agreed on:

1. Exact CIN
2. Exact current company name
3. Exact previous company name
4. Fuzzy matches using PostgreSQL `pg_trgm`

We'll also support state/status filters and pagination. The frontend will receive only the requested page of results—not all 600 companies.

## 1. Add the CIN fuzzy-search index

You already created trigram indexes for current and previous company names. Add one for CIN too, so typo-tolerant CIN searches can use an index.

Run this once in your database:

```sql
CREATE INDEX IF NOT EXISTS idx_companies_cin_trgm
ON companies USING GIN (company_number gin_trgm_ops);
```

## 2. Create `app/services/company_search.py`

This service receives a database connection, searches PostgreSQL, and returns only the requested page.

<CodeBlock language="python" editable>
import math
from typing import Any

from psycopg.rows import dict_row

def search_companies(
    conn,
    query: str = "",
    state: str | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> dict[str, Any]:
    """
    Search companies by CIN, current name, or previous name.

    Priority:
      1. Exact CIN
      2. Exact current name
      3. Exact previous name
      4. Fuzzy matches
    """

    query = query.strip()
    normalized_query = "".join(
        char.lower() for char in query if char.isalnum()
    )

    if page < 1:
        raise ValueError("Page must be at least 1")

    if not 1 <= limit <= 50:
        raise ValueError("Limit must be between 1 and 50")

    # Only attempt fuzzy CIN matching when the query looks
    # sufficiently like a CIN rather than an ordinary name.
    cin_like = (
        len(normalized_query) >= 8
        and any(char.isalpha() for char in normalized_query)
        and any(char.isdigit() for char in normalized_query)
    )

    offset = (page - 1) * limit

    params = {
        "query": query,
        "normalized_query": normalized_query,
        "cin_query": normalized_query.upper(),
        "cin_like": cin_like,
        "state": state,
        "status": status,
        "limit": limit,
        "offset": offset,
    }

    where_clause = """
        (
            %(query)s = ''
            OR regexp_replace(
                lower(company_number), '[^a-z0-9]', '', 'g'
            ) = %(normalized_query)s
            OR regexp_replace(
                lower(name), '[^a-z0-9]', '', 'g'
            ) = %(normalized_query)s
            OR regexp_replace(
                lower(coalesce(old_name, '')), '[^a-z0-9]', '', 'g'
            ) = %(normalized_query)s
            OR (
                char_length(%(query)s) >= 3
                AND (
                    (
                        %(cin_like)s
                        AND company_number %% %(cin_query)s
                    )
                    OR name <% %(query)s
                    OR (
                        old_name IS NOT NULL
                        AND old_name <% %(query)s
                    )
                )
            )
        )
        AND (%(state)s IS NULL OR state = %(state)s)
        AND (%(status)s IS NULL OR status = %(status)s)
    """

    # Keep the thresholds local to this transaction.
    # They control how similar a string must be to count as a match.
    with conn.transaction():
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT set_config('pg_trgm.similarity_threshold', '0.25', true)"
            )
            cursor.execute(
                "SELECT set_config('pg_trgm.word_similarity_threshold', '0.35', true)"
            )

        # Count all matching records, not just the current page.
        count_sql = f"""
            SELECT COUNT(*)
            FROM companies
            WHERE {where_clause}
        """

        with conn.cursor() as cursor:
            cursor.execute(count_sql, params)
            total = cursor.fetchone()[0]

        # Fetch only the requested page.
        search_sql = f"""
            SELECT
                company_number,
                name,
                old_name,
                state,
                incorporated,
                status,
                paid_up_capital_inr,

                CASE
                    WHEN regexp_replace(
                        lower(company_number),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s
                        THEN 'Exact CIN'

                    WHEN regexp_replace(
                        lower(name),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s
                        THEN 'Exact current name'

                    WHEN regexp_replace(
                        lower(coalesce(old_name, '')),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s
                        THEN 'Exact previous name'

                    WHEN %(query)s = ''
                        THEN 'Browse'

                    ELSE 'Similar match'
                END AS match_type,

                GREATEST(
                    similarity(company_number, %(cin_query)s),
                    word_similarity(%(query)s, name),
                    word_similarity(%(query)s, coalesce(old_name, ''))
                ) AS relevance

            FROM companies
            WHERE {where_clause}

            ORDER BY
                CASE
                    WHEN regexp_replace(
                        lower(company_number),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s THEN 1

                    WHEN regexp_replace(
                        lower(name),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s THEN 2

                    WHEN regexp_replace(
                        lower(coalesce(old_name, '')),
                        '[^a-z0-9]', '', 'g'
                    ) = %(normalized_query)s THEN 3

                    ELSE 4
                END,
                relevance DESC,
                name ASC,
                company_number ASC

            LIMIT %(limit)s OFFSET %(offset)s
        """

        with conn.cursor(row_factory=dict_row) as cursor:
            cursor.execute(search_sql, params)
            items = cursor.fetchall()

    total_pages = math.ceil(total / limit) if total else 0

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_previous": page > 1 and total > 0,
    }
</CodeBlock>

**A note about the SQL:** In the Python query, `%%` represents PostgreSQL's `%` trigram operator. Psycopg uses `%` for parameter placeholders, so we escape the operator as `%%`.

## 3. Important: escape the `word_similarity` operators

Because Psycopg uses `%` for parameter placeholders, change these two lines in the SQL string:

```python
OR name <%% %(query)s
OR (
    old_name IS NOT NULL
    AND old_name <%% %(query)s
)
```

This ensures Psycopg sends PostgreSQL's `<%` operator correctly.

## 4. How the search behaves

Suppose the database contains:

| Company name | CIN |
|---|---|
| Aarohan Agro Private Limited | CIN001 |
| Aarohan Agro India Limited | CIN002 |
| Bluepeak Infra India Limited | CIN003 |

Searching `Aarohan Agro Private Limited` gives the exact name match first. Searching `Aarohan Agroo` can return similar company names. Searching a CIN prioritizes an exact CIN match.

The `relevance` value ranks fuzzy matches; it is not a probability or confidence percentage. We'll tune the thresholds after testing against your actual dataset.

**Next step:** connect this service to a FastAPI endpoint such as `GET /api/companies/search`, with query parameters for `q`, `state`, `status`, `page`, and `limit`.

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)