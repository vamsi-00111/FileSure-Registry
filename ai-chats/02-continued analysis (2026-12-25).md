# Build Company Search (1)

> Conversation link : https://chatgpt.com/c/6b2b6f50-5734-83e8-a7ab-a710d08bac08
> Model : GPT 6 mini
> Created : Dec 23, 2026, 12:20 PM
> Updated : Dec 24, 2026, 12:38 PM
> Messages : 31

## ChatGPT

The issue is clear: **your local `main` and GitHub's `main` have different commit histories.**

- Local `main`: `d79b0c1` — `setup environment`
- Remote `main`: `21042c2`
- Remote `master`: `d79b0c1` — same commit as your local branch.

That's why Git rejected the push. Don't use `git push --force` yet; we should first inspect what exists on GitHub's `main` so we don't accidentally overwrite files or history.

### Step 1 — Fetch the remote branches

Run:

```bash
git fetch origin
```

### Step 2 — Compare the histories

Then run:

```bash
git log --oneline --graph --decorate --all -10
```

And:

```bash
git diff --stat main..origin/main
```

### Step 3 — Send me the output

I'll use it to determine the safest way to:

1. Make your local `main` the correct project branch.
2. Replace or preserve the existing GitHub `main` content as appropriate.
3. Set `main` as the default branch.
4. Remove the old `master` branch once everything is verified.

**Important:** Deleting `master` alone does not erase its old commits or data if those commits remain reachable elsewhere. We'll handle that separately if your goal is to remove the old data from GitHub's history.

## You

| **company_number** |              **name** |                           **old_name** |              **state** | **incorporated** | **status** | **paid_up_capital_inr** |          |
| -----------------: | --------------------: | -------------------------------------: | ---------------------: | ---------------: | ---------: | ----------------------: | -------- |
|                  0 | U63241UP2023PTC100000 |      Chandika Textiles Private Limited |                    NaN |    Uttar Pradesh | 2023-07-22 |              Strike Off | 14200000 |
|                  1 | U26441RJ1988PLC100137 |           Bluepeak Infra India Limited |                    NaN |        Rajasthan | 1988-03-18 |                  Active | 1500000  |
|                  2 | U63583TN2003PTC100274 | Kaveriya Trading India Private Limited |                    NaN |       Tamil Nadu | 2003-11-25 |              Strike Off | 10200000 |
|                  3 | U91543WB1991PTC100411 |     Quillon Agro India Private Limited | Everline Foods Pvt Ltd |      West Bengal | 1991-10-04 |                  Active | 47400000 |
|                  4 | U77625KA1992PTC100548 |      Parvatiya Trading Private Limited |                    NaN |        Karnataka | 1992-08-08 |                  Active | 46700000 |

## ChatGPT

Good. This sample gives us the actual dataset structure. We can now design the search around the real fields instead of making assumptions.

## 1. Understanding the dataset

Your CSV contains these seven fields:

| Column | Meaning | Example |
|---|---|---|
| `company_number` | Company identification number (CIN) | `U63241UP2023PTC100000` |
| `name` | Current registered company name | Chandika Textiles Private Limited |
| `old_name` | Previous company name | Everline Foods Pvt Ltd |
| `state` | Registered state | Uttar Pradesh |
| `incorporated` | Incorporation date | 2023-07-22 |
| `status` | Company status | Strike Off |
| `paid_up_capital_inr` | Paid-up capital in rupees | 14200000 |

The numbers `0, 1, 2, 3, 4` on the left are pandas DataFrame indexes, not company records or company numbers.

## 2. What this means for our search engine

We need to support four search scenarios:

| User searches | Search should match |
|---|---|
| `U63241UP2023PTC100000` | Exact CIN |
| `Chandika Textiles` | Current company name |
| `Everline Foods` | Previous company name |
| `Chandkia Textiles` | Typo-tolerant current name |

We should prioritize matches in this order:

1. Exact CIN
2. Exact current company name
3. Exact previous company name
4. Fuzzy current company name
5. Fuzzy previous company name

This helps prevent a fuzzy name match from outranking an exact CIN match.

## 3. One important next step

Before implementing search, I need the complete dataset statistics. Run this in your project:

```python
import pandas as pd

df = pd.read_csv("data/companies.csv")

print("SHAPE:", df.shape)
print("\nCOLUMNS:")
print(df.columns.tolist())

print("\nDATA TYPES:")
print(df.dtypes)

print("\nMISSING VALUES:")
print(df.isnull().sum())

print("\nDUPLICATE CIN:")
print(df["company_number"].duplicated().sum())

print("\nDUPLICATE CURRENT NAMES:")
print(df["name"].duplicated().sum())

print("\nCOMPANY STATUS:")
print(df["status"].value_counts(dropna=False))

print("\nSTATE COUNT:")
print(df["state"].nunique())

print("\nOLD NAME COVERAGE:")
print(df["old_name"].notna().sum())

print("\nSAMPLE RECORDS:")
print(df.head(10).to_string(index=False))
```

**Send me the output.** Then we'll decide how to normalize company names, handle missing old names, distinguish similar company names, and build the search engine.

I want us to understand the dataset and search logic before writing the React frontend.

## You

| `incorporated`       | Incorporation date | 2023-07-22 |
| -------------------- | ------------------ | ---------- |
| `status`             | Company status     | Strike Off |
| `paid_up_capital_in` |                    |            |

&#x20;what this 3 columns means

## ChatGPT

These three columns describe a company's registration date, legal operating status, and financial capital.

### 1. `incorporated` — Incorporation date

The date when the company was officially registered with the government (MCA – Ministry of Corporate Affairs in India).

Example: `2023-07-22`

This means the company was legally incorporated on **22 July 2023**.

### 2. `status` — Company status

Indicates the company's current registration status.

Examples:

- **Active:** The company is registered and currently active according to the registry.
- **Strike Off:** The company has been removed from the register of companies. It is generally no longer an active registered company.
- **Under Process:** A status indicating that a particular regulatory process is underway, if present in the dataset.

For your search application, this should be an important filter.

### 3. `paid_up_capital_inr` — Paid-up capital in Indian rupees

This is the actual amount of share capital that shareholders have paid to the company for their shares.

Example:

`14200000` = ₹1,42,00,000 = **₹1.42 crore**

Another example:

`1500000` = ₹15,00,000 = **₹15 lakh**

**Important distinction:**

- Authorized capital: Maximum share capital the company is permitted to issue.
- Paid-up capital: Amount shareholders have actually paid for issued shares.

For FileSure, we can display this column in a readable format such as ₹1.42 Cr instead of showing `14200000`.

These three fields can also become useful filters or sorting options in your company search interface.

## You

lets do small analysis on data

## ChatGPT

Let's perform a small **Exploratory Data Analysis (EDA)** on the FileSure company dataset before building the search engine.

Our goal is to understand the data, identify potential problems, and discover what information users should be able to filter.

## 1. What we'll analyze

| Analysis | What we want to understand |
|---|---|
| Dataset size | How many companies are present? |
| Missing values | Which fields have incomplete information? |
| Company status | How many Active vs Strike Off companies? |
| State distribution | Which states have the most companies? |
| Incorporation year | How are companies distributed across years? |
| Paid-up capital | What is the typical company capital? |
| Duplicate records | Are any CINs or names repeated? |
| Old names | How many companies have previous names? |

## 2. Run this analysis

Create a file named `analyze.py` in your project directory.

<CodeBlock language="python" editable>
import pandas as pd

# Load dataset
df = pd.read_csv("data/companies.csv")

print("=" * 50)
print("1. DATASET OVERVIEW")
print("=" * 50)

print("Total companies:", len(df))
print("Total columns:", len(df.columns))
print("\nColumns:", df.columns.tolist())

print("\n" + "=" * 50)
print("2. MISSING VALUES")
print("=" * 50)

print(df.isnull().sum())

print("\n" + "=" * 50)
print("3. COMPANY STATUS DISTRIBUTION")
print("=" * 50)

print(df["status"].value_counts(dropna=False))

print("\n" + "=" * 50)
print("4. STATE DISTRIBUTION - TOP 10")
print("=" * 50)

print(df["state"].value_counts().head(10))

print("\n" + "=" * 50)
print("5. INCORPORATION YEAR")
print("=" * 50)

df["incorporated"] = pd.to_datetime(
    df["incorporated"], errors="coerce"
)

print(df["incorporated"].dt.year.value_counts().sort_index())

print("\n" + "=" * 50)
print("6. PAID-UP CAPITAL")
print("=" * 50)

capital = pd.to_numeric(
    df["paid_up_capital_inr"], errors="coerce"
)

print(capital.describe())

print("\nCapital in INR:")
print("Median:", capital.median())
print("Maximum:", capital.max())
print("Minimum:", capital.min())

print("\n" + "=" * 50)
print("7. DUPLICATE RECORDS")
print("=" * 50)

print("Duplicate CINs:", df["company_number"].duplicated().sum())
print("Duplicate current names:", df["name"].duplicated().sum())

print("\n" + "=" * 50)
print("8. OLD COMPANY NAMES")
print("=" * 50)

print("Companies with old names:", df["old_name"].notna().sum())
print("Companies without old names:", df["old_name"].isna().sum())
</CodeBlock>

Run:

```bash
python analyze.py
```

## 3. What we'll do with the results

Once you share the output, we'll make three practical decisions:

1. **Search design:** Which columns need exact matching and which need fuzzy matching?
2. **Filters:** Which filters are useful based on actual distributions?
3. **Data quality:** What happens when names, dates, capital, or status values are missing or duplicated?

One important thing: we'll analyze the actual values rather than assume all 600 records are clean.

**Run the script and paste its output here.** We'll interpret each result together before moving to implementation.

## You

i want to see the rows of the duplicated name companies

## ChatGPT

Use pandas `duplicated()` to retrieve **all rows belonging to duplicated company names**, not just the duplicate count.

Add this to your `analyze.py`:

```python
# Find all companies with duplicated current names
duplicate_names = df[
    df["name"].duplicated(keep=False)
].sort_values("name")

print("\nALL COMPANIES WITH DUPLICATED NAMES:")
print(duplicate_names.to_string(index=False))

print("\nTotal rows involved:", len(duplicate_names))
print("Unique duplicated names:", duplicate_names["name"].nunique())
```

### Understand `keep=False`

Normally:

```python
df["name"].duplicated()
```

Marks only the second and subsequent occurrences as duplicates.

But:

```python
df["name"].duplicated(keep=False)
```

Marks **every occurrence** of a repeated name, including the first one.

### Bonus: See each duplicated name and its frequency

```python
print(
    df["name"]
    .value_counts()
    .loc[lambda x: x > 1]
)
```

**Why this matters for FileSure:** Two companies can have the same registered name but different CINs, states, incorporation dates, or capital. Your search UI should distinguish them using these details rather than treating the name as a unique identifier.

## You

U67246MH2007PTC135483                Aarohan Agro Private Limited                                   NaN   Maharashtra   2007-06-20            Active             13900000
U62177TG1996PTC124660                Aarohan Agro Private Limited                                   NaN     Telangana   1996-08-06       Amalgamated              9400000 this means they belong to seperate braaches

## ChatGPT

Not necessarily. These two records represent **two separately registered companies with the same company name**, not necessarily two branches of one company.

Let's examine them:

| Detail | Company 1 | Company 2 |
|---|---|---|
| Name | Aarohan Agro Private Limited | Aarohan Agro Private Limited |
| CIN | U67246MH2007PTC135483 | U62177TG1996PTC124660 |
| State | Maharashtra | Telangana |
| Incorporated | 20 June 2007 | 6 August 1996 |
| Status | Active | Amalgamated |
| Paid-up capital | ₹1.39 Cr | ₹94 Lakh |

### What does this mean?

1. **Different CINs:** They are separate legal company registrations.
2. **Different states:** One is registered in Maharashtra and the other in Telangana.
3. **Different incorporation dates:** They were registered at different times.
4. **Amalgamated:** The second company's status indicates it has undergone a merger or amalgamation process. It should not be treated as an ordinary active company.

### Are they branches?

A branch is generally an office or establishment of the same legal company. It doesn't normally receive a separate CIN just because it operates in another state.

These records could represent:
- Two independently incorporated companies with identical names.
- Companies that may have had a corporate relationship.
- A historical company and another company with the same name.

We cannot establish their relationship from these CSV rows alone.

### Important for your FileSure project

This is actually a valuable search requirement.

When someone searches `Aarohan Agro Private Limited`, your application should display both records separately.

**My recommendation:** Use CIN as the unique company identifier, never the company name.

That way, your application won't accidentally merge two legally distinct companies.

## You

what about this approach  lets upload the dataset in aws cloud and use redis for large number of user and implement the hybrid search or do update csv in a database what do u suggest is it too complecatesd

## ChatGPT

Your idea is technically good, but I would **simplify the architecture for FileSure** rather than immediately introducing AWS, Redis, and multiple infrastructure services.

There are two separate problems here:

1. **Search correctness:** How do we find the right company, including typos, previous names, and duplicate names?
2. **Scalability:** How do we support many users searching simultaneously?

We should solve the first problem properly before adding infrastructure for the second.

## 1. My recommended architecture

<box border radius="lg" padding={3} gap={3}>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} align="center">
    **React + TypeScript frontend**

    <text color="secondary" size="xs">Search · Filters · Company results</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" />
  </box>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} align="center">
    **FastAPI backend**

    <text color="secondary" size="xs">API · Validation · Search orchestration</text>
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" />
  </box>
  <box border radius="md" padding={3} gap={2}>
    **PostgreSQL database**

    <text color="secondary" size="xs">Stores all 600 company records</text>
    <divider color="subtle"/>
    **Hybrid search**

    - Exact CIN matching
    - Exact current-name matching
    - Previous-name matching
    - Fuzzy name matching
  </box>
  <box align="center">
    <icon name="arrow-down" color="secondary" />
  </box>
  <box background="rgba(22,163,74,0.08)" radius="md" padding={3} align="center">
    **Search results**

    <text color="secondary" size="xs">Ranked, filtered and paginated</text>
  </box>
</box>

## 2. Should we upload the CSV to AWS or put it in a database?

I recommend **importing the CSV into PostgreSQL**.

| Option | Purpose | My recommendation |
|---|---|---|
| CSV on AWS S3 | Stores the original dataset file | Optional |
| PostgreSQL | Stores and searches company records | <badge color="success">Recommended</badge> |
| Redis | Caches frequently requested results | Add later |
| Fuse.js | Performs fuzzy search in JavaScript | Good alternative for a simple frontend-only implementation |

Why PostgreSQL?

- You can filter by state and status directly.
- You can search CINs and company names.
- You can store multiple companies with identical names.
- You can add indexes for faster searching.
- You can update company records without rewriting the CSV.

The CSV becomes your initial data source. You import it once into PostgreSQL rather than reading the CSV for every search.

## 3. Where does Redis fit?

Imagine 1,000 users search for the same company.

Without caching:

```text
1000 users
    |
    v
FastAPI
    |
    v
PostgreSQL
    |
    v
1000 database queries
```

With Redis caching:

```text
1000 users
    |
    v
FastAPI
    |
    v
Redis cache
    |
    |-- Cache hit --> Return cached result
    |
    |-- Cache miss --> PostgreSQL
```

Redis can reduce repeated database queries.

But remember:

**Redis does not automatically make your application handle 1,000 users.**

You also need to consider:
- Multiple API workers.
- Database connection pooling.
- Pagination.
- Query optimization.
- Rate limiting.
- Appropriate server resources.

For 600 records, Redis is not necessary initially. PostgreSQL can handle this dataset very comfortably with a sensible design.

## 4. How should we implement hybrid search?

I'd use PostgreSQL's `pg_trgm` extension for typo-tolerant name matching.

For example:

User searches:

`Aarohan Agro`

Our search logic:

| Priority | Matching method |
|---|---|
| 1 | Exact CIN |
| 2 | Exact current company name |
| 3 | Exact old company name |
| 4 | Similar current company name |
| 5 | Similar old company name |

We can combine these results and rank them.

This also lets us distinguish two companies with identical names using their separate CINs.

## 5. Implementation roadmap

I'd build it in these stages:

<list connector="solid" marker="number" gap={2}>
  <list-item>
    **Dataset preparation**

    Clean the CSV, inspect missing values and duplicates, and normalize names.
  </list-item>
  <list-item>
    **PostgreSQL**

    Create a company table and import all 600 records.
  </list-item>
  <list-item>
    **Hybrid search**

    Implement exact CIN, exact name, old-name and fuzzy matching.
  </list-item>
  <list-item>
    **FastAPI**

    Build search, filtering, pagination and company-detail endpoints.
  </list-item>
  <list-item>
    **React frontend**

    Create a polished search interface with typo suggestions, filters and distinct company results.
  </list-item>
  <list-item>
    **Deployment**

    Deploy the frontend, backend and database. Add Redis only if there's a demonstrated reason.
  </list-item>
</list>

## My final recommendation

<box border radius="lg" padding={3} gap={2}>
  <badge color="success">Best starting architecture</badge>
  <title size="xl">React + FastAPI + PostgreSQL</title>
  <text color="secondary" size="sm">Add PostgreSQL pg_trgm for fuzzy matching.</text>
  - No Redis initially.
  - No AWS infrastructure initially.
  - Import CSV into PostgreSQL.
  - Deploy publicly once the application works.
</box>

This is not overcomplicated, but it demonstrates real backend engineering, database design, search algorithms and deployment.

**One important question:** Do you want to use PostgreSQL because you specifically want to demonstrate backend/database engineering, or would you prefer the simplest possible implementation that meets the FileSure assignment requirements? 

My preference is PostgreSQL because it gives us a stronger engineering project without introducing unnecessary infrastructure.

## You

ok first give schema of the table then to init that schema

## ChatGPT

Let's design the PostgreSQL schema first. We'll keep it simple but production-minded, with support for hybrid search later.

## 1. Company table schema

We'll use `companies` as the table name.

| Column | PostgreSQL type | Constraint / purpose |
|---|---|---|
| `company_number` | VARCHAR(25) | Primary key (CIN) |
| `name` | TEXT | Current registered company name |
| `old_name` | TEXT | Previous company name, nullable |
| `state` | VARCHAR(100) | Registered state |
| `incorporated` | DATE | Incorporation date |
| `status` | VARCHAR(50) | Company registration status |
| `paid_up_capital_inr` | BIGINT | Paid-up capital in rupees |

**Why these types?**

- `VARCHAR(25)` for CIN because it is an identifier, not a number.
- `TEXT` for names because company names can vary in length.
- `DATE` for incorporation because we need date filtering and sorting.
- `BIGINT` for capital because financial values can exceed the range of a normal 32-bit integer.
- `old_name` is nullable because not every company has a previous name.

## 2. SQL schema

Create a file called `schema.sql`.

<CodeBlock language="sql" editable>
-- Enable fuzzy text matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create companies table
CREATE TABLE IF NOT EXISTS companies (
    company_number VARCHAR(25) PRIMARY KEY,
    name TEXT NOT NULL,
    old_name TEXT,
    state VARCHAR(100),
    incorporated DATE,
    status VARCHAR(50),
    paid_up_capital_inr BIGINT
);

-- Indexes for common filters
CREATE INDEX IF NOT EXISTS idx_companies_state
ON companies(state);

CREATE INDEX IF NOT EXISTS idx_companies_status
ON companies(status);

CREATE INDEX IF NOT EXISTS idx_companies_incorporated
ON companies(incorporated);

-- Fuzzy search indexes
CREATE INDEX IF NOT EXISTS idx_companies_name_trgm
ON companies USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_companies_old_name_trgm
ON companies USING GIN (old_name gin_trgm_ops);
</CodeBlock>

## 3. Initialize PostgreSQL

If PostgreSQL is already installed and running on Ubuntu, open its shell:

```bash
sudo -u postgres psql
```

Create a database:

```sql
CREATE DATABASE filesure;
```

Create a dedicated user:

```sql
CREATE USER filesure_user WITH PASSWORD 'change_this_password';
```

Grant database access:

```sql
GRANT ALL PRIVILEGES ON DATABASE filesure TO filesure_user;
```

Exit:

```sql
\q
```

Now connect to your database:

```bash
psql -h localhost -U filesure_user -d filesure
```

Run your schema:

```bash
psql -h localhost -U filesure_user -d filesure -f schema.sql
```

If you get a permission error when creating the extension, connect as the PostgreSQL administrator and run:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

## 4. Verify the schema

Connect to the database:

```bash
psql -h localhost -U filesure_user -d filesure
```

Run:

```sql
\d companies
```

Check indexes:

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'companies';
```

<badge color="success">Expected result</badge>

You should have one `companies` table with seven columns and indexes for filtering and fuzzy name search.

**Next:** We'll import your CSV into this table using Python and pandas/psycopg, with validation for missing values, invalid dates, duplicate CINs and numeric conversion.

## You

i want to use render postgress

## ChatGPT

Perfect. Let's use **Render PostgreSQL** instead of installing PostgreSQL locally.

This means your database will be hosted in the cloud, and your FastAPI backend can connect to it from anywhere.

Our architecture becomes:

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} width="100%" align="center">
    **React frontend**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} width="100%" align="center">
    **FastAPI backend**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(22,163,74,0.09)" radius="md" padding={3} width="100%" align="center">
    **Render PostgreSQL**
    <text color="secondary" size="xs">Companies table · Search indexes · Company records</text>
  </box>
</box>

The table schema we designed remains the same. We only change where PostgreSQL runs.

## 1. Create your Render database

1. Open <Link url="https://dashboard.render.com/new/database" title="Render – Create PostgreSQL"/>.
2. Configure it as follows:

| Setting | Suggested value |
|---|---|
| Name | `filesure-db` |
| Database | `filesure` |
| User | `filesure_user` |
| Region | Singapore (or nearest available region) |
| PostgreSQL version | Default |
| Plan | Free, if available and suitable for testing |

<badge color="warning">Important</badge> Render's free PostgreSQL database currently expires after 30 days. After expiration, it becomes inaccessible; you have another 14 days to upgrade before deletion. For a project you want to keep running, account for this limitation. <Cite refs={["turn772182search10","turn772182search1"]}/>

2. Click **Create Database**.
3. Wait until the database status becomes `Available`.

## 2. Get your database connection URL

Open your database in Render and navigate to **Connect**.

You'll find two URLs:

| URL | When to use |
|---|---|
| Internal Database URL | Backend deployed on Render in the same region |
| External Database URL | Connecting from your Ubuntu laptop |

For now, copy the **External Database URL** because we're developing locally. <Cite refs={["turn772182search0","turn772182search2"]}/>

It looks something like:

```text
postgresql://username:password@hostname:5432/database_name
```

Don't share the actual URL publicly. It contains your database credentials.

## 3. Connect from Ubuntu

Install the PostgreSQL client if you don't have it:

```bash
sudo apt update
sudo apt install postgresql-client
```

Connect using the external URL:

```bash
psql "YOUR_EXTERNAL_DATABASE_URL"
```

Once connected, test:

```sql
SELECT version();
```

## 4. Initialize the schema

Use the `schema.sql` we designed earlier. The SQL remains unchanged.

Run:

```bash
psql "YOUR_EXTERNAL_DATABASE_URL" -f schema.sql
```

Verify:

```bash
psql "YOUR_EXTERNAL_DATABASE_URL"
```

```sql
\dt

\d companies
```

You should see your `companies` table.

## 5. Important: Python connection configuration

Later, we'll configure FastAPI using an environment variable:

`.env`

```env
DATABASE_URL=YOUR_EXTERNAL_DATABASE_URL
```

Never commit `.env` to GitHub.

When we deploy FastAPI to Render, we'll replace the external URL with the **internal URL**. That keeps database traffic on Render's private network. <Cite refs={["turn772182search0","turn772182search4"]}/>

---

**Your next task:** Create the Render database and tell me when its status shows `Available`.

Then we'll connect to it from your Ubuntu terminal and initialize the schema together. We'll do this one step at a time.

## You

or do u have any better database that runs in cloud better than this

## ChatGPT

Yes. After comparing the available options, **I'd choose Neon PostgreSQL for FileSure instead of Render PostgreSQL.**

The biggest reason is that you want a cloud database that can remain free during development without a 30-day expiration.

## 1. Cloud PostgreSQL comparison

<text color="secondary" size="xs">Provider limits checked December 2026. Free-tier allowances can change.</text>

| Provider | Free-tier characteristics | My assessment |
|---|---|---|
| <Link ref="turn682247search5" title="Neon"/> | 1 GB/project, 100 compute hours/month | <badge color="success">Best fit</badge> |
| <Link ref="turn682247search9" title="Prisma Postgres"/> | 2 GB/workspace, 200K operations/month | Very good |
| <Link ref="turn682247search0" title="Render"/> | 1 GB, expires after 30 days | Avoid for long-term free use |
| <Link ref="turn682247search4" title="Supabase"/> | 500 MB database quota, pauses after inactivity | Good if you need Auth and Storage |

Sources: <Cite refs={["turn682247search0","turn682247search5","turn682247search9","turn682247search1"]}/>

## 2. Why I recommend Neon

<AsyncImage query="Neon serverless PostgreSQL database dashboard projects interface" aspectRatio="16:9" width="100%" maxHeight={180} fit="contain"/>

<Link url="https://neon.com/" title="Neon PostgreSQL"/>

Neon gives you:

- Standard PostgreSQL.
- Serverless compute that scales to zero when idle.
- Automatic wake-up when a query arrives.
- Database branching.
- Connection pooling.
- Support for PostgreSQL extensions, including `pg_trgm`.

Its free plan includes 1 GB storage per project and 100 compute-unit hours per month. The database doesn't expire after 30 days, although compute usage is limited. <Cite refs={["turn682247search5","turn682247search8"]}/>

## 3. Our FileSure architecture

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} width="100%" align="center">
    <icon name="monitor" size="xl"/>
    **React + TypeScript**
    <text color="secondary" size="xs">Frontend</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(59,130,246,0.09)" radius="md" padding={3} width="100%" align="center">
    <icon name="server" size="xl"/>
    **FastAPI**
    <text color="secondary" size="xs">Search API and business logic</text>
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box border radius="md" padding={3} width="100%" align="center">
    <icon name="database" size="xl"/>
    **Neon PostgreSQL**
    <text color="secondary" size="xs">Company records + pg_trgm indexes</text>
  </box>
  <text color="secondary" size="xs">Redis can be added later if caching becomes necessary.</text>
</box>

## 4. What I want you to do

1. Open <Link url="https://console.neon.tech/" title="Neon Console"/>.
2. Sign up or log in.
3. Create a project named `filesure`.
4. Select PostgreSQL and choose a region close to your backend deployment region.
5. Copy the connection string.

Don't expose the connection string or commit it to GitHub.

## 5. One architectural decision

We'll keep the database schema we already designed:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE companies (
    company_number VARCHAR(25) PRIMARY KEY,
    name TEXT NOT NULL,
    old_name TEXT,
    state VARCHAR(100),
    incorporated DATE,
    status VARCHAR(50),
    paid_up_capital_inr BIGINT
);

CREATE INDEX idx_companies_name_trgm
ON companies USING GIN (name gin_trgm_ops);

CREATE INDEX idx_companies_old_name_trgm
ON companies USING GIN (old_name gin_trgm_ops);
```

No changes to our schema are needed just because we're switching providers.

**My recommendation: Let's settle on Neon + FastAPI + React + PostgreSQL.** Create the Neon project first; then we'll initialize the schema and import the 600 companies.

## You

what happens when i use local database for production rather than cloud

## ChatGPT

You *can* use a local PostgreSQL database in production, but it changes who is responsible for hosting, availability, security and maintenance.

The important distinction is that **local database doesn't mean local to every user. It means the database runs on a machine you control.**

## 1. Local database vs cloud database

<grid columns={2} gap={3}>
  <grid-item>
    <AsyncImage query="developer desktop computer running local PostgreSQL server home workstation" aspectRatio="5:4" width="100%"/>
    **Local PostgreSQL**
    <text color="secondary" size="xs">Database runs on your own machine or server.</text>
  </grid-item>
  <grid-item>
    <AsyncImage query="cloud data center server racks infrastructure" aspectRatio="5:4" width="100%"/>
    **Cloud PostgreSQL**
    <text color="secondary" size="xs">Database runs on a managed cloud provider.</text>
  </grid-item>
</grid>

| Factor | Local database | Cloud database |
|---|---|---|
| Hosting | Your machine/server | Cloud provider |
| Internet access | Requires server connectivity | Available remotely |
| Maintenance | Your responsibility | Provider handles much of it |
| Backups | You configure them | Managed options available |
| Scaling | You manage hardware | Easier to scale |
| Availability | Depends on your server | Depends on provider and plan |
| Cost | Hardware + electricity + maintenance | Subscription or free tier |

## 2. What happens if you use your laptop as production database?

Imagine FileSure has 1,000 users.

<box border radius="lg" padding={3} gap={2}>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **1,000 users**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(59,130,246,0.08)" radius="md" padding={3} align="center">
    **FastAPI deployed online**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box border radius="md" padding={3} align="center">
    **Your laptop running PostgreSQL**
  </box>
  <text color="danger" weight="medium" size="sm">Potential problems</text>
  - Laptop shuts down → database unavailable.
  - Internet disconnects → database inaccessible.
  - Power failure → service interrupted.
  - Limited RAM and CPU → performance bottlenecks.
  - Exposing your laptop to the internet → additional security risks.
</box>

Your users might not be able to search companies even though your frontend and backend are online.

## 3. But what if local PostgreSQL runs on a dedicated server?

That's different.

You can install PostgreSQL on an AWS EC2 instance, a VPS, or a dedicated server.

This is technically a self-managed production database.

It can work very well, but you become responsible for:

- Database backups and recovery.
- Security updates.
- Monitoring.
- Disk space.
- Database replication and failover.
- Connection management.
- Disaster recovery.

This is how many companies operate their own databases.

## 4. What I recommend for FileSure

<box border radius="lg" padding={3} gap={3}>
  <badge color="success">Recommended</badge>
  **Development**
  - Local PostgreSQL using Docker.
  - Test schema, SQL queries and search logic locally.

  <divider color="subtle"/>
  **Production**
  - Managed Neon PostgreSQL.
  - FastAPI deployed online.
  - React frontend deployed online.
  - Redis only when needed.
</box>

One important point: you don't need a cloud database just because you have 1,000 users. A properly indexed PostgreSQL database with 600 company records can handle substantial search traffic. Your actual bottleneck may be API workers, connection limits or infrastructure rather than the database itself.

**My advice:** Learn to run PostgreSQL locally first, then deploy the same schema to Neon. This teaches you both local database administration and cloud database deployment without maintaining two different database designs.

## You

now give code to config file where u can import data from .env use pydantic settings

## ChatGPT

Let's create a centralized configuration using **Pydantic Settings**. This will allow FastAPI and other modules to access the database URL and application settings without reading `.env` repeatedly.

## 1. Install dependencies

Since you're using Python 3.12 and `uv`:

```bash
uv pip install "pydantic-settings>=2.7,<3" "psycopg[binary]>=3.2,<4"
```

## 2. Project structure

Create this structure:

```text
FileSure/
├── app/
│   ├── __init__.py
│   └── core/
│       ├── __init__.py
│       └── config.py
├── .env
├── .env.example
├── .gitignore
└── requirements.txt
```

## 3. Environment variables

Create `.env`:

```env
APP_NAME=FileSure
APP_ENV=development
DEBUG=true

DATABASE_URL=postgresql://username:password@hostname:5432/filesure

DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
```

Keep your actual database credentials here. Never commit this file.

Create `.env.example` with placeholder values:

```env
APP_NAME=FileSure
APP_ENV=development
DEBUG=true

DATABASE_URL=postgresql://username:password@hostname:5432/filesure

DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
```

## 4. Create `app/core/config.py`

<CodeBlock language="python" editable>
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
    database_url: SecretStr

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

    @property
    def database_url_value(self) -> str:
        """Return the actual database URL."""
        return self.database_url.get_secret_value()

@lru_cache
def get_settings() -> Settings:
    """
    Load settings once and cache them.
    Subsequent calls reuse the same Settings instance.
    """
    return Settings()

settings = get_settings()
</CodeBlock>

## 5. How to import settings anywhere

For example, in `app/main.py`:

```python
from fastapi import FastAPI
from app.core.config import settings

app = FastAPI(
    title=settings.app_name,
    debug=settings.debug,
)

@app.get("/")
def health_check():
    return {
        "app": settings.app_name,
        "environment": settings.app_env,
    }
```

Access your database URL:

```python
from app.core.config import settings

database_url = settings.database_url_value
```

Access pool configuration:

```python
min_size = settings.db_pool_min_size
max_size = settings.db_pool_max_size
```

## 6. Add `.env` to `.gitignore`

```gitignore
.env
.env.*
!.env.example

__pycache__/
.venv/
.pytest_cache/
```

## 7. Important: How Pydantic Settings works

When you execute:

```python
from app.core.config import settings
```

The following happens:

<box border radius="lg" padding={3} gap={2} align="center">
  <box background="rgba(59,130,246,0.08)" padding={3} radius="md" width="100%" align="center">
    **get_settings()**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(59,130,246,0.08)" padding={3} radius="md" width="100%" align="center">
    **Pydantic Settings**
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box border padding={3} radius="md" width="100%" align="center">
    Reads `.env` and validates values
  </box>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(22,163,74,0.08)" padding={3} radius="md" width="100%" align="center">
    **Cached Settings object**
  </box>
</box>

`@lru_cache` ensures the settings object is created once per Python process rather than re-reading `.env` on every import.

### 8. Test the configuration

Run this from your project root:

```bash
python -c "from app.core.config import settings; print(settings.app_name); print(settings.app_env); print('Database configured:', bool(settings.database_url_value))"
```

Expected output:

```text
FileSure
development
Database configured: True
```

Don't print the actual database URL because it contains credentials.

**Next step:** We'll create a PostgreSQL connection module using `psycopg` connection pooling and your Pydantic settings, then use it to initialize and populate the `companies` table.

## You

give better versions of pydantic to add

## ChatGPT

For your FileSure project, I recommend using the latest stable **Pydantic V2** packages with Python 3.12.

As of December 23, 2026, these are the latest releases I found:

| Package | Version |
|---|---:|
| `pydantic` | `2.14.4` |
| `pydantic-settings` | `2.16.4` |

Sources: <Link ref="turn242027search1" title="Pydantic releases"/> · <Link ref="turn242027search3" title="Pydantic Settings releases"/>.

## 1. Install pinned versions

Using `uv`:

```bash
uv pip install "pydantic==2.14.4" "pydantic-settings==2.16.4"
```

For your `pyproject.toml`:

```toml
dependencies = [
    "pydantic==2.14.4",
    "pydantic-settings==2.16.4",
]
```

## 2. Verify installed versions

```bash
python -c "import pydantic, pydantic_settings; print('Pydantic:', pydantic.__version__); print('Pydantic Settings:', pydantic_settings.__version__)"
```

Expected:

```text
Pydantic: 2.14.4
Pydantic Settings: 2.16.4
```

**My recommendation:** Pin these exact versions for now. Don't use `>=2.7,<3` when you want reproducible project environments. We can upgrade deliberately after testing compatibility.

## You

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

        return value why this

## ChatGPT

This code validates your **PostgreSQL connection pool configuration**. Let's understand why we need it.

## 1. First, what is a connection pool?

Imagine 100 users accessing FileSure simultaneously.

Every time a request needs the database, your application needs a database connection.

Instead of opening and closing a new connection for every request, we maintain a pool of reusable connections.

For example:

```text
FastAPI requests
       |
       v
 Connection Pool
   /    |     \
 Conn1 Conn2  Conn3
   |     |      |
   +-----+------+
          |
          v
      PostgreSQL
```

- `db_pool_min_size`: Minimum number of connections maintained in the pool.
- `db_pool_max_size`: Maximum number of connections the pool can maintain.

## 2. Why `Field(default=2, ge=1)`?

```python
db_pool_min_size: int = Field(default=2, ge=1)
```

Let's break it down:

- `int`: Must be an integer.
- `default=2`: If you don't provide a value, use 2.
- `ge=1`: Greater than or equal to 1.

So these are valid:

```env
DB_POOL_MIN_SIZE=2
DB_POOL_MIN_SIZE=5
```

This is invalid:

```env
DB_POOL_MIN_SIZE=0
```

Because a pool with zero minimum connections is not allowed by this configuration.

The same logic applies to `db_pool_max_size`.

## 3. Why do we need `field_validator`?

Consider this configuration:

```env
DB_POOL_MIN_SIZE=10
DB_POOL_MAX_SIZE=5
```

Both values individually satisfy `ge=1`.

But logically, this configuration makes no sense:

```text
Minimum connections = 10
Maximum connections = 5
```

The minimum cannot exceed the maximum.

That's why we add a custom validator.

```python
@field_validator("db_pool_max_size")
@classmethod
def validate_pool_size(cls, value: int, info):
    min_size = info.data.get("db_pool_min_size", 1)

    if value < min_size:
        raise ValueError(
            "DB_POOL_MAX_SIZE must be >= DB_POOL_MIN_SIZE"
        )

    return value
```

### How does it work?

Suppose `.env` contains:

```env
DB_POOL_MIN_SIZE=10
DB_POOL_MAX_SIZE=5
```

Pydantic processes the fields in their declared order.

1. It validates `db_pool_min_size` first.
2. It validates `db_pool_max_size` next.
3. The validator receives the current `value` (5).
4. `info.data` contains previously validated fields.
5. It retrieves `db_pool_min_size` (10).
6. It checks whether `5 < 10`.
7. Since the condition is true, it raises `ValueError`.

<badge color="success">Result</badge>

Your application fails during configuration loading instead of starting with an invalid pool configuration.

## 4. Why return `value`?

```python
return value
```

If the configuration is valid, Pydantic accepts the value and continues creating the Settings object.

If invalid, the exception stops validation.

## 5. Try these examples

{@body const cases = [{min:2,max:10},{min:5,max:5},{min:10,max:5},{min:0,max:5}]}
<box border radius="lg" padding={3} gap={3}>
  **Test the pool configuration**
  {#each cases as c}
    <row align="center" justify="between">
      <text tabularNums>MIN = {c.min}, MAX = {c.max}</text>
      {#if c.min < 1 || c.max < 1 || c.max < c.min}
        <badge color="danger">Invalid</badge>
      {:else}
        <badge color="success">Valid</badge>
      {/if}
    </row>
  {/each}
</box>

## 6. One improvement I'd make

For this particular validation, Pydantic V2 supports `model_validator`, which is a natural fit for checking relationships between multiple fields.

```python
from pydantic import model_validator

@model_validator(mode="after")
def validate_pool_size(self):
    if self.db_pool_max_size < self.db_pool_min_size:
        raise ValueError(
            "DB_POOL_MAX_SIZE must be >= DB_POOL_MIN_SIZE"
        )
    return self
```

I'd prefer this version because we're validating a relationship between two fields, not just validating one field independently.

**Remember the main concept:** `Field()` validates individual values; `field_validator()` customizes individual field validation; `model_validator()` validates relationships across the entire settings model.

## You

why min and max could u explain more clearly

## ChatGPT

Think of `min_size` and `max_size` as the **minimum and maximum number of database connections your FastAPI application can keep open at a time.**

Let's understand this with a real FileSure example.

## 1. First, what is a database connection?

Suppose a user searches for:

`Aarohan Agro Private Limited`

FastAPI needs to communicate with PostgreSQL to retrieve the matching companies.

To communicate, it needs a database connection.

Think of a connection as a communication channel between FastAPI and PostgreSQL.

<box border radius="lg" padding={3} gap={2}>
  **One database connection**
  <box background="rgba(59,130,246,0.09)" padding={3} radius="md" align="center">
    FastAPI
  </box>
  <box align="center">
    <icon name="arrow-down-up" color="secondary" size="xl"/>
    <text color="secondary" size="xs">Database connection</text>
  </box>
  <box background="rgba(22,163,74,0.09)" padding={3} radius="md" align="center">
    PostgreSQL
  </box>
</box>

## 2. Why do we need multiple connections?

Imagine five users search simultaneously.

If you have only one connection:

- User 1 uses the connection.
- Other users may have to wait until it becomes available.

With multiple connections:

<box border radius="lg" padding={3} gap={3}>
  **Five simultaneous requests**
  <grid columns={5} gap={1}>
    {#each [1,2,3,4,5] as n}
      <grid-item>
        <box background="rgba(59,130,246,0.09)" radius="md" padding={2} align="center">
          <icon name="user" size="lg"/>
          <text size="xs">User {n}</text>
        </box>
      </grid-item>
    {/each}
  </grid>
  <icon name="arrow-down" color="secondary"/>
  **Connection pool**
  <grid columns={5} gap={1}>
    {#each [1,2,3,4,5] as n}
      <grid-item>
        <box border radius="md" padding={2} align="center" gap={1}>
          <icon name="cable" color="success"/>
          <text size="xs">Conn {n}</text>
        </box>
      </grid-item>
    {/each}
  </grid>
  <icon name="arrow-down" color="secondary"/>
  <box background="rgba(22,163,74,0.09)" padding={3} radius="md" align="center">
    **PostgreSQL**
  </box>
</box>

Each request can acquire an available connection, execute its query, and return the connection to the pool.

## 3. What exactly are MIN and MAX?

Suppose you configure:

```python
db_pool_min_size = 2
db_pool_max_size = 10
```

This means:

**MIN = 2**

Your connection pool maintains at least two connections while running.

Even if nobody is using FileSure, those minimum connections can remain open.

**MAX = 10**

Your pool can grow to a maximum of ten connections when more requests need database access.

It cannot create an eleventh connection through that pool.

| Situation | Connections |
|---|---:|
| No incoming requests | 2 |
| Two simultaneous requests | 2 |
| Five simultaneous requests | Up to 5 |
| Ten simultaneous requests | Up to 10 |
| Twenty simultaneous requests | Maximum 10; others wait |

One important detail: the pool may reuse connections, and the actual number depends on whether requests need them simultaneously.

## 4. What happens when 20 users arrive but MAX is 10?

Suppose:

```python
db_pool_min_size = 2
db_pool_max_size = 10
```

And 20 requests arrive together.

1. Ten requests acquire connections.
2. The other ten wait for an available connection.
3. When one request finishes, it returns its connection.
4. A waiting request can acquire that connection.

If waiting exceeds the configured timeout, the request can fail with a pool timeout.

**MAX does not mean your application supports only ten users.** It means no more than ten connections are simultaneously maintained by that particular pool.

## 5. What values should FileSure use?

For initial development:

```python
db_pool_min_size: int = 1
db_pool_max_size: int = 5
```

Why?

- Small dataset: 600 companies.
- Search queries are relatively lightweight.
- We don't need many database connections.
- Neon has compute and connection limits to consider.

Later, we can tune the values based on actual traffic and database limits.

## 6. One important distinction

| Concept | Meaning |
|---|---|
| Users | People accessing FileSure |
| Requests | API operations users make |
| Connections | Communication channels to PostgreSQL |
| Connection pool | Reusable collection of database connections |

For example, 1,000 users do not necessarily require 1,000 database connections.

**The main idea to remember:**

- MIN = How many connections should the pool maintain at minimum?
- MAX = How many connections is the pool allowed to maintain at maximum?

That's all these two settings control.

## You

then what happens if 100 users aceess it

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

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)