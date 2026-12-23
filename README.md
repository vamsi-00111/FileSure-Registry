# FileSure

### Intelligent Company Registry Search Platform

**Discover companies faster with exact matching, historical name search, and PostgreSQL-powered fuzzy search.**

<p align="center">
  <a href="https://filesure-registry-1.onrender.com">Live Application</a> •
  <a href="https://filesure-registry.onrender.com/docs">API Documentation</a> •
  <a href="https://github.com/vamsi-00111/FileSure-Registry">Source Code</a>
</p>

---

## Overview

FileSure is a company registry search platform designed to simplify company discovery.

Finding a company in a large registry can be difficult when users don't know its exact registered name. Traditional search systems that rely only on exact matching can fail when users enter incomplete names, spelling variations, or previous company names.

FileSure solves this problem through a multi-stage search strategy combining:

- Exact CIN matching.
- Exact current company-name matching.
- Previous company-name matching.
- PostgreSQL trigram-based fuzzy matching.

The platform uses React and TypeScript for the frontend, FastAPI for the backend, and Neon PostgreSQL for data storage and search.

## Live Application

| Component | Link |
|---|---|
| Web Application | [FileSure](https://filesure-registry-1.onrender.com) |
| Backend API | [FastAPI Backend](https://filesure-registry.onrender.com) |
| API Documentation | [Swagger UI](https://filesure-registry.onrender.com/docs) |
| Health Check | [Health Endpoint](https://filesure-registry.onrender.com/health) |

---

## Features

### Company Search
- Search companies using company names and CIN.
- Prioritize exact matches.
- Search historical company names.
- Find similar company names using fuzzy matching.

### Company Directory
- Browse company records.
- Server-side pagination.
- Filter company records using available attributes.

### Performance
- PostgreSQL `pg_trgm` for fuzzy search.
- In-memory TTL caching for repeated searches.
- Psycopg connection pooling.
- Server-side pagination to avoid loading the entire registry into the browser.

### Reliability
- API rate limiting using SlowAPI.
- Centralized application configuration using Pydantic Settings.
- Separate frontend and backend deployments.
- CORS configuration for controlled frontend access.

### User Experience
- Search history stored in browser local storage.
- Responsive React interface.
- Dedicated search and company directory pages.

---

## System Architecture

FileSure follows a three-layer architecture consisting of a frontend, backend, and database.

```mermaid
flowchart TB
    USER(["User"])

    subgraph FRONTEND["Frontend - Render Static Site"]
        UI["React + TypeScript"]
        VITE["Vite"]
        HISTORY[("Browser Local Storage<br/>Search History")]
        UI --- VITE
        UI <--> HISTORY
    end

    subgraph BACKEND["Backend - Render Web Service"]
        API["FastAPI Application"]
        CORS["CORS Middleware"]
        RATE["SlowAPI<br/>Rate Limiter"]

        subgraph SERVICES["Application Services"]
            SEARCH["Company Search"]
            DIRECTORY["Company Directory"]
            FILTERS["Company Filters"]
        end

        CACHE[("In-Memory TTL Cache")]
        POOL["Psycopg Connection Pool"]

        API --> CORS
        CORS --> RATE
        RATE --> SEARCH
        RATE --> DIRECTORY
        RATE --> FILTERS

        SEARCH <--> CACHE
        SEARCH --> POOL
        DIRECTORY --> POOL
        FILTERS --> POOL
    end

    subgraph DATABASE["Database - Neon PostgreSQL"]
        DB[("Company Registry Data")]
        TRGM["pg_trgm<br/>Fuzzy Matching"]
        DB --- TRGM
    end

    USER --> UI
    UI <-->|"HTTPS / REST API"| API
    POOL <-->|"SQL Queries"| DB

    classDef frontend fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef backend fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef database fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef cache fill:#fef3c7,stroke:#d97706,color:#78350f

    class UI,VITE frontend
    class API,CORS,RATE,SEARCH,DIRECTORY,FILTERS,POOL backend
    class DB,TRGM database
    class CACHE,HISTORY cache
```

### Request Flow

1. The user enters a company name or CIN.
2. React sends an HTTP request to the FastAPI backend.
3. CORS middleware handles cross-origin access.
4. SlowAPI applies endpoint-specific rate limits.
5. The appropriate service processes the request.
6. The search service checks the in-memory cache.
7. If there is a cache miss, PostgreSQL is queried through the connection pool.
8. PostgreSQL executes the search and returns matching records.
9. The backend sends the response to the frontend.

---

## Search Strategy

FileSure uses a multi-stage matching strategy to prioritize accurate results while supporting approximate searches.

| Priority | Matching Method | Description |
|---|---|---|
| 1 | Exact CIN | Matches the Corporate Identification Number |
| 2 | Exact Current Name | Matches the current registered company name |
| 3 | Previous Name | Matches historical company names |
| 4 | Fuzzy Matching | Finds similar names using trigram similarity |

### PostgreSQL Fuzzy Search

FileSure uses PostgreSQL's `pg_trgm` extension.

Trigram matching compares groups of three consecutive characters to estimate text similarity.

For example, a search for:

```text
Infosys Limted
```

can still identify:

```text
Infosys Limited
```

This makes company discovery more flexible than exact string matching alone.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Build Tool | Vite |
| Icons | Lucide React |
| Backend | FastAPI |
| Backend Language | Python |
| Database | Neon PostgreSQL |
| Database Driver | Psycopg 3 |
| Connection Pooling | Psycopg Connection Pool |
| Search | PostgreSQL `pg_trgm` |
| Caching | Cachetools |
| Rate Limiting | SlowAPI |
| Configuration | Pydantic Settings |
| Deployment | Render |

---

## Project Structure

```text
FileSure/
│
├── app/
│   ├── api/
│   │   └── routes/
│   │       ├── companies.py
│   │       └── __init__.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   └── rate_limiter.py
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── search.py
│   │
│   ├── services/
│   │   ├── company_directory.py
│   │   ├── company_filters.py
│   │   ├── company_search.py
│   │   ├── search_cache.py
│   │   └── __init.py
│   │
│   └── main.py
│
├── database/
│   ├── connection.py
│   ├── import_companies.py
│   └── setup.py
│
├── settings/
│   ├── company.py
│   ├── config.py
│   └── __init__.py
│
├── data/
│   └── companies.csv
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Header.tsx
│   │   │   │   └── Sidebar.tsx
│   │   │   └── search/
│   │   │       └── SearchHistory.tsx
│   │   │
│   │   ├── pages/
│   │   │   ├── CompaniesPage.tsx
│   │   │   ├── CompaniesPage.css
│   │   │   └── SearchPage.tsx
│   │   │
│   │   ├── services/
│   │   │   ├── companyApi.ts
│   │   │   ├── directoryApi.ts
│   │   │   └── searchHistory.ts
│   │   │
│   │   ├── types/
│   │   │   ├── company.ts
│   │   │   ├── directory.ts
│   │   │   └── searchHistory.ts
│   │   │
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   │
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── test/
│   ├── check.py
│   └── __init__.py
│
├── main.py
├── pyproject.toml
├── requirements.txt
├── uv.lock
├── .python-version
├── .gitignore
└── README.md
```

---

## API Reference

**Base URL**

```text
https://filesure-registry.onrender.com
```

### Available Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/api/companies/search` | Search company records |
| GET | `/api/companies/directory` | Browse company records |
| GET | `/api/companies/filters` | Retrieve filter options |

### Example Search Request

```http
GET /api/companies/search?q=Infosys&page=1&limit=20
```

| Parameter | Description |
|---|---|
| `q` | Company name or CIN |
| `page` | Requested page number |
| `limit` | Maximum results per page |

For complete request parameters and response schemas, visit the [interactive API documentation](https://filesure-registry.onrender.com/docs).

---

## Local Development

### Prerequisites

- Python 3.12+
- Node.js and npm
- PostgreSQL database
- Git
- uv

### 1. Clone the Repository

```bash
git clone https://github.com/vamsi-00111/FileSure-Registry.git

cd FileSure-Registry
```

### 2. Backend Installation

Create a virtual environment:

```bash
uv venv --python 3.12
```

Activate it:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
uv pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
NEON_DATABASE_URL=your_postgresql_connection_string

APP_ENV=development
DEBUG=true

DB_POOL_MIN_SIZE=2
DB_POOL_MAX_SIZE=10
```

Replace the database URL with your own PostgreSQL connection string.

Never commit `.env` files or expose database credentials.

### 4. Database Setup

Configure your PostgreSQL database and required schema before starting the application.

The repository includes database setup and import utilities:

```text
database/setup.py
database/import_companies.py
```

The company dataset is located at:

```text
data/companies.csv
```

Use the database setup and import scripts according to their configuration.

### 5. Start the Backend

```bash
uvicorn app.main:app --reload
```

Backend:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Installation

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

## Environment Variables

### Backend Configuration

| Variable | Description |
|---|---|
| `NEON_DATABASE_URL` | PostgreSQL connection string |
| `APP_ENV` | Application environment |
| `DEBUG` | Enables or disables debug mode |
| `DB_POOL_MIN_SIZE` | Minimum database connections |
| `DB_POOL_MAX_SIZE` | Maximum database connections |

### Frontend Configuration

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | FastAPI backend base URL |

**Local development:**

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

**Production:**

```env
VITE_API_BASE_URL=https://filesure-registry.onrender.com
```

Vite embeds environment variables during the production build. Redeploy the frontend after changing production environment variables.

---

## Performance and Scalability

FileSure incorporates several performance-focused design decisions.

### Connection Pooling

Psycopg Connection Pool maintains reusable database connections.

- Reduces connection establishment overhead.
- Controls concurrent database connections.
- Improves database resource utilization.

### In-Memory Caching

Cachetools TTL cache stores eligible search results temporarily.

- Reduces repeated database queries.
- Improves repeated-search response times.
- Automatically expires entries based on the configured TTL.

The current cache is process-local and is not shared across multiple backend instances.

### Server-Side Pagination

The backend retrieves records in pages rather than loading the entire company dataset into the browser.

- Reduces frontend memory usage.
- Limits data transfer.
- Supports browsing large datasets.

### Rate Limiting

SlowAPI provides endpoint-specific request limits to protect the backend from excessive requests.

The current rate limiter uses in-memory storage, so counters are process-local.

### Future Distributed Architecture

For larger deployments, Redis can be introduced to support shared caching and distributed rate limiting across multiple backend instances.

---

## Deployment

FileSure uses Render for application hosting and Neon for managed PostgreSQL.

| Component | Platform | Deployment Type |
|---|---|---|
| Frontend | Render | Static Site |
| Backend | Render | Web Service |
| Database | Neon | Managed PostgreSQL |

The frontend communicates with the backend through HTTPS REST API requests.

The backend uses CORS configuration to permit requests from the deployed frontend origin.

---

## Future Improvements

- [ ] Redis-based distributed caching.
- [ ] Shared rate-limiting storage.
- [ ] Improved search ranking and relevance scoring.
- [ ] Additional company filters.
- [ ] Automated unit and integration testing.
- [ ] CI/CD quality checks.
- [ ] Application logging and monitoring.
- [ ] Performance benchmarking under concurrent workloads.

---

## Author

**Vamsi Gandavarapu**

- GitHub: [@vamsi-00111](https://github.com/vamsi-00111)
- Repository: [FileSure Registry](https://github.com/vamsi-00111/FileSure-Registry)

---

<p align="center">
  <strong>FileSure</strong><br/>
  Making company discovery faster, smarter, and more accessible.
</p>