# Build Company Search (5)

> Conversation link : https://chatgpt.com/c/6b2baa6c-ed28-83ee-b08f-f385ceae617b
> Model : GPT 6
> Created : Dec 23, 2026, 4:33 PM
> Updated : Dec 24, 2026, 12:52 PM
> Messages : 25

## ChatGPT

## Step 1 — Build the dashboard layout

First, let's create the layout components. The sidebar and header will be independent of the search functionality.

### 1. Create the folders

Run from `frontend`:

```bash
mkdir -p src/components/layout
mkdir -p src/components/search
mkdir -p src/components/companies
mkdir -p src/hooks
```

### 2. Create `src/components/layout/Sidebar.tsx`

<CodeBlock language="tsx" editable>
import {
  ShieldCheck,
  Search,
  History,
  Building2,
  Settings,
  PanelLeftClose,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { id: "search", label: "Company Search", icon: Search },
      { id: "history", label: "Search History", icon: History },
      { id: "companies", label: "Companies", icon: Building2 },
    ],
  },
];

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h2>FileSure</h2>
          <span>REGISTRY INTELLIGENCE</span>
        </div>
      </div>

      <div className="sidebar-navigation">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="nav-heading">{group.label}</p>

            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${
                    activePage === item.id ? "active" : ""
                  }`}
                  onClick={() => onNavigate(item.id)}
                  type="button"
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${
            activePage === "settings" ? "active" : ""
          }`}
          onClick={() => onNavigate("settings")}
          type="button"
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="sidebar-user">
          <div className="user-avatar">FS</div>

          <div>
            <strong>FileSure Workspace</strong>
            <span>Company Registry</span>
          </div>
        </div>

        <PanelLeftClose
          size={17}
          className="sidebar-collapse-icon"
        />
      </div>
    </aside>
  );
}

export default Sidebar;
</CodeBlock>

### 3. Create `src/components/layout/Header.tsx`

<CodeBlock language="tsx" editable>
import { Bell, ChevronRight } from "lucide-react";

interface HeaderProps {
  currentPage: string;
}

const pageTitles: Record<string, string> = {
  search: "Company Search",
  history: "Search History",
  companies: "Companies",
  settings: "Settings",
};

function Header({ currentPage }: HeaderProps) {
  return (
    <header className="top-header">
      <div className="breadcrumb">
        <span>Workspace</span>
        <ChevronRight size={15} />
        <strong>{pageTitles[currentPage] ?? "Dashboard"}</strong>
      </div>

      <div className="header-actions">
        <span className="environment-label">
          <span className="environment-dot" />
          Registry connected
        </span>

        <button
          type="button"
          className="header-icon-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
        </button>

        <div className="header-avatar">FS</div>
      </div>
    </header>
  );
}

export default Header;
</CodeBlock>

### 4. Replace `src/App.tsx`

For this step, we're only building the shell. Search functionality will be added back into its own component in the next step.

<CodeBlock language="tsx" editable>
import { useState } from "react";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("search");

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>
                {activePage === "search"
                  ? "Company Search"
                  : activePage === "history"
                    ? "Search History"
                    : activePage === "companies"
                      ? "Companies"
                      : "Settings"}
              </h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

          <section className="dashboard-placeholder">
            <div className="placeholder-icon">
              <Building2Icon />
            </div>

            <h2>Workspace ready</h2>
            <p>
              Your company search interface will appear here.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

function Building2Icon() {
  return <span>▦</span>;
}

export default App;
</CodeBlock>

### 5. Replace `src/App.css`

<CodeBlock language="css" editable>
.dashboard {
  display: flex;
  min-height: 100vh;
  background: #f7f9fc;
}

/* Sidebar */

.sidebar {
  width: 255px;
  min-width: 255px;
  background: #111d32;
  color: #d5deeb;
  display: flex;
  flex-direction: column;
  padding: 25px 17px 18px;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 30px;
}

.brand-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  background: #2563eb;
  color: white;
  border-radius: 11px;
}

.sidebar-brand h2 {
  color: white;
  font-size: 21px;
  margin: 0;
  letter-spacing: -0.7px;
}

.sidebar-brand span {
  display: block;
  font-size: 9px;
  letter-spacing: 1.1px;
  color: #8797af;
  margin-top: 4px;
}

.sidebar-navigation {
  flex: 1;
}

.nav-heading {
  color: #7889a3;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.2px;
  padding: 0 11px;
  margin: 12px 0 12px;
}

.nav-item {
  width: 100%;
  border: none;
  background: transparent;
  color: #aebbd0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 5px;
  cursor: pointer;
  text-align: left;
  font-size: 13px;
  transition: background 0.2s, color 0.2s;
}

.nav-item:hover {
  background: #1c2b45;
  color: white;
}

.nav-item.active {
  background: #263e64;
  color: white;
  font-weight: 600;
}

.sidebar-bottom {
  border-top: 1px solid #293951;
  padding-top: 15px;
}

.sidebar-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 5px 5px;
}

.user-avatar,
.header-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
}

.user-avatar {
  background: #314968;
  color: white;
}

.sidebar-user strong {
  font-size: 11px;
  display: block;
  color: white;
}

.sidebar-user span {
  font-size: 10px;
  color: #8999b0;
  display: block;
  margin-top: 4px;
}

.sidebar-collapse-icon {
  display: none;
}

/* Main area */

.dashboard-main {
  flex: 1;
  min-width: 0;
}

.top-header {
  height: 72px;
  background: white;
  border-bottom: 1px solid #e8edf4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 38px;
}

.breadcrumb,
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.breadcrumb {
  color: #8995a7;
  font-size: 12px;
}

.breadcrumb strong {
  color: #273449;
  font-weight: 600;
}

.header-actions {
  gap: 22px;
}

.environment-label {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #64748b;
  font-size: 11px;
}

.environment-dot {
  width: 7px;
  height: 7px;
  background: #16a36a;
  border-radius: 50%;
}

.header-icon-button {
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
}

.header-avatar {
  background: #e7efff;
  color: #2563eb;
}

/* Content */

.dashboard-content {
  max-width: 1440px;
  margin: auto;
  padding: 42px 40px;
}

.page-intro {
  margin-bottom: 30px;
}

.page-eyebrow {
  font-size: 10px;
  color: #2563eb;
  font-weight: 700;
  letter-spacing: 1.2px;
  margin-bottom: 10px;
}

.page-intro h1 {
  color: #172338;
  font-size: 28px;
  letter-spacing: -0.8px;
  margin: 0;
}

.page-intro > div > p:last-child {
  color: #8290a3;
  font-size: 13px;
  margin-top: 9px;
}

.dashboard-placeholder {
  min-height: 320px;
  border: 1px dashed #d5deea;
  border-radius: 13px;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.placeholder-icon {
  width: 50px;
  height: 50px;
  display: grid;
  place-items: center;
  background: #edf3ff;
  color: #2563eb;
  border-radius: 13px;
  font-size: 25px;
}

.dashboard-placeholder h2 {
  font-size: 16px;
  color: #263449;
  margin: 18px 0 6px;
}

.dashboard-placeholder p {
  color: #94a0b0;
  font-size: 12px;
}

@media (max-width: 800px) {
  .sidebar {
    width: 75px;
    min-width: 75px;
    padding: 20px 10px;
  }

  .sidebar-brand {
    justify-content: center;
    padding: 0 0 30px;
  }

  .sidebar-brand > div:last-child,
  .nav-heading,
  .nav-item span,
  .sidebar-user,
  .sidebar-collapse-icon {
    display: none;
  }

  .nav-item {
    justify-content: center;
    padding: 13px 5px;
  }

  .top-header {
    padding: 0 18px;
  }

  .dashboard-content {
    padding: 28px 18px;
  }

  .environment-label {
    display: none;
  }
}
</CodeBlock>

### 6. Update `src/index.css`

<CodeBlock language="css" editable>
* {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  min-width: 320px;
  min-height: 100%;
}

body {
  font-family: Inter, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  background: #f7f9fc;
  color: #172338;
}

button,
input,
select {
  font: inherit;
}
</CodeBlock>

## Step 7 — Run the frontend

```bash
npm run dev
```

Also run:

```bash
npm run build
npm run lint
```

<badge color="success">Step 1 complete when verified</badge>

You should now see the navy sidebar, navigation, top header and spacious workspace.

**Next:** We'll build the actual search page as separate components, including the search bar, filter panel and company results. We will also make the sidebar navigation functional rather than leaving placeholder pages.

## You

[plugin:vite:import-analysis] Failed to resolve import "./components/layout/Sidebar" from "src/App.tsx". Does the file exist?
/home/user/GEN_AI_PROJECTS/FileSure/frontend/src/App.tsx:4:20
1  |  import { useState } from "react";
2  |  import Sidebar from "./components/layout/Sidebar";
   |                       ^
3  |  import Header from "./components/layout/Header";
4  |  import "./App.css";

## ChatGPT

This error means Vite cannot find `Sidebar.tsx` at the import path. Most likely, the component files haven't been created yet, or they were saved in a different folder.

### 1. Check your folder structure

From the `frontend` directory, run:

```bash
find src/components -maxdepth 3 -type f
```

You should see:

```text
src/components/layout/Sidebar.tsx
src/components/layout/Header.tsx
```

### 2. If the files are missing, create them

```bash
mkdir -p src/components/layout
```

Create the first file:

```bash
nano src/components/layout/Sidebar.tsx
```

Paste the `Sidebar.tsx` code from the previous step, save with `Ctrl + O`, Enter, and exit with `Ctrl + X`.

Then create:

```bash
nano src/components/layout/Header.tsx
```

Paste the `Header.tsx` code and save.

### 3. Verify the imports

Your `App.tsx` should contain:

```tsx
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
```

Linux filenames are case-sensitive. `sidebar.tsx` and `Sidebar.tsx` are different filenames.

### 4. Restart Vite

```bash
npm run dev
```

**Before proceeding:** Run this command and share its output:

```bash
find src -maxdepth 4 -type f | sort
```

I'll check your actual folder structure so we don't introduce more import errors.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$ find src/components -maxdepth 3 -type f
find: ‘src/components’: No such file or directory
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$

## ChatGPT

That's the issue. The `src/components` directory doesn't exist yet. The earlier `mkdir` command either wasn't executed or was run from a different directory.

You're currently in the correct directory:

```text
~/GEN_AI_PROJECTS/FileSure/frontend
```

### 1. Create the folders

Run:

```bash
mkdir -p src/components/layout
mkdir -p src/components/search
mkdir -p src/components/companies
mkdir -p src/hooks
```

### 2. Verify

```bash
find src -maxdepth 3 -type d | sort
```

You should see:

```text
src
src/components
src/components/companies
src/components/layout
src/components/search
src/hooks
```

### 3. Create the component files

```bash
touch src/components/layout/Sidebar.tsx
touch src/components/layout/Header.tsx
```

Now paste the respective code I provided earlier into those two files.

**Important:** Creating an empty file only fixes the missing-path issue. You must paste the component code before the dashboard can render.

After that, Vite should resolve both imports.

## You

ure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$ find src/components -maxdepth 3 -type f
src/components/layout/header.tsx
src/components/layout/sidebar.tsx
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$

## ChatGPT

Found the problem! Your files are named with lowercase letters:

```text
header.tsx
sidebar.tsx
```

But your `App.tsx` imports them with uppercase letters:

```tsx
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
```

Linux is case-sensitive, so these paths don't match.

### Fix (recommended)

Rename the files to match your imports:

```bash
mv src/components/layout/sidebar.tsx src/components/layout/Sidebar.tsx
mv src/components/layout/header.tsx src/components/layout/Header.tsx
```

Verify:

```bash
ls src/components/layout
```

Expected:

```text
Header.tsx
Sidebar.tsx
```

Vite should now resolve the imports. If it doesn't refresh automatically, restart:

```bash
npm run dev
```

**No need to change your `App.tsx` imports.**

## You

in company search there is nothing like a search bar to search

## ChatGPT

Correct. In the previous step, we replaced your old `App.tsx` with the new dashboard shell, so the original search interface disappeared. We haven't reconnected it yet.

Let's bring back the working company search without changing your backend.

## Step 2 — Restore the company search interface

We'll create a separate `SearchPage` component. This keeps the dashboard layout independent from search logic.

### 1. Create `src/pages/SearchPage.tsx`

Run:

```bash
mkdir -p src/pages
touch src/pages/SearchPage.tsx
```

### 2. Before writing the code

I want to preserve your existing working features:
- Debounced search (300 ms).
- State and status filters.
- Pagination.
- Loading and error handling.
- Request cancellation using `AbortController`.
- Backend API integration.

**Please share your current `src/App.tsx` from before the dashboard replacement if you have a backup.** If not, share your current `src/services/companyApi.ts` and `src/types/company.ts`.

That way, I'll reconstruct the search page using your actual API contracts instead of guessing and potentially breaking working functionality.

## You

import { useState } from "react";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("search");

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>
                {activePage === "search"
                  ? "Company Search"
                  : activePage === "history"
                    ? "Search History"
                    : activePage === "companies"
                      ? "Companies"
                      : "Settings"}
              </h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

          <section className="dashboard-placeholder">
            <div className="placeholder-icon">
              <Building2Icon />
            </div>

            <h2>Workspace ready</h2>
            <p>
              Your company search interface will appear here.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

function Building2Icon() {
  return <span>▦</span>;
}

export default App;
 companyApi.ts

import type {
  CompanySearchParams,
  CompanySearchResponse,
  CompanyFilters,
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

export async function getCompanyFilters(): Promise<CompanyFilters> {
  const response = await fetch(
    `${API_BASE_URL}/api/companies/filters`,
  );

  if (!response.ok) {
    throw new Error("Failed to load company filters.");
  }

  return response.json() as Promise<CompanyFilters>;
}
company.ts

export type MatchType =
  | "Exact CIN"
  | "Exact current name"
  | "Exact previous name"
  | "Similar match";

export interface CompanyFilters {
  states: string[];
  statuses: string[];
}

export interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: string | null;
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

## ChatGPT

Perfect. We have everything needed to restore your original search functionality.

We'll create a dedicated `SearchPage.tsx` using your existing API and TypeScript interfaces. Your backend does not need any changes.

## Step 1 — Create `src/pages/SearchPage.tsx`

Replace the empty file with this code:

<CodeBlock language="tsx" editable>
import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Building2,
  MapPin,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
} from "lucide-react";

import {
  searchCompanies,
  getCompanyFilters,
} from "../services/companyApi";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "../types/company";

function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [filters, setFilters] = useState<CompanyFilters>({
    states: [],
    statuses: [],
  });

  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [results, setResults] = useState<CompanySearchResponse | null>(null);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(true);
  const [error, setError] = useState("");

  // Load filter options once when the page mounts.
  useEffect(() => {
    let active = true;

    async function loadFilters() {
      try {
        const data = await getCompanyFilters();

        if (active) {
          setFilters(data);
        }
      } catch {
        if (active) {
          setError("Unable to load company filters.");
        }
      } finally {
        if (active) {
          setFilterLoading(false);
        }
      }
    }

    loadFilters();

    return () => {
      active = false;
    };
  }, []);

  // Debounce search input.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch search results.
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults(null);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function performSearch() {
      setLoading(true);
      setError("");

      try {
        const data = await searchCompanies(
          {
            q: debouncedQuery,
            state: selectedState || undefined,
            status: selectedStatus || undefined,
            page,
            limit: 20,
          },
          controller.signal,
        );

        setResults(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while searching.",
        );
        setResults(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    performSearch();

    return () => controller.abort();
  }, [debouncedQuery, selectedState, selectedStatus, page]);

  function clearFilters() {
    setSelectedState("");
    setSelectedStatus("");
    setPage(1);
  }

  function formatCapital(value: string | null) {
    if (!value) return "Not available";

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "Not available";

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  function formatDate(value: string) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const hasActiveFilters = Boolean(selectedState || selectedStatus);

  return (
    <div className="search-page">
      <section className="search-panel">
        <div className="search-panel-heading">
          <div>
            <h2>Find a registered company</h2>
            <p>
              Search by company name, CIN, or previous company name.
            </p>
          </div>

          <div className="search-heading-icon">
            <Building2 size={21} />
          </div>
        </div>

        <div className="search-input-wrapper">
          <Search size={20} className="search-input-icon" />

          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter company name or CIN..."
            aria-label="Search companies"
          />

          {query && (
            <button
              type="button"
              className="clear-search"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}

          <span className="search-shortcut">Company Registry</span>
        </div>

        <div className="search-helper">
          <span>Examples:</span>
          <button onClick={() => setQuery("Infosys")}>Infosys</button>
          <button onClick={() => setQuery("TCS")}>TCS</button>
          <button onClick={() => setQuery("Reliance")}>Reliance</button>
        </div>
      </section>

      <section className="filter-section">
        <div className="filter-heading">
          <div>
            <SlidersHorizontal size={17} />
            <strong>Refine results</strong>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="filter-controls">
          <label>
            <span>State</span>
            <select
              value={selectedState}
              onChange={(event) => {
                setSelectedState(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All states</option>
              {filters.states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Company status</span>
            <select
              value={selectedStatus}
              onChange={(event) => {
                setSelectedStatus(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All statuses</option>
              {filters.statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="results-section">
        <div className="results-heading">
          <div>
            <h2>Search results</h2>
            <p>
              {debouncedQuery.length >= 2
                ? `Results matching "${debouncedQuery}"`
                : "Your matching companies will appear here."}
            </p>
          </div>

          {results && (
            <span className="result-count">
              {results.total.toLocaleString("en-IN")} companies found
            </span>
          )}
        </div>

        {loading && (
          <div className="search-message">
            <LoaderCircle className="loading-spinner" size={25} />
            <p>Searching company registry...</p>
          </div>
        )}

        {!loading && error && (
          <div className="search-message error-message">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && debouncedQuery.length < 2 && (
          <div className="search-message empty-message">
            <div className="empty-icon">
              <Search size={26} />
            </div>
            <h3>Start your company search</h3>
            <p>
              Enter at least two characters to find registered companies.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          debouncedQuery.length >= 2 &&
          results &&
          results.items.length === 0 && (
            <div className="search-message empty-message">
              <div className="empty-icon">
                <Building2 size={26} />
              </div>
              <h3>No companies found</h3>
              <p>Try another company name or adjust your filters.</p>
            </div>
          )}

        {!loading &&
          results &&
          results.items.length > 0 && (
            <div className="company-results">
              {results.items.map((company: Company) => (
                <CompanyCard
                  key={company.company_number}
                  company={company}
                  formatCapital={formatCapital}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

        {!loading && results && results.total_pages > 1 && (
          <div className="pagination">
            <span>
              Page {results.page} of {results.total_pages}
            </span>

            <div>
              <button
                type="button"
                disabled={!results.has_previous}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                disabled={!results.has_next}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface CompanyCardProps {
  company: Company;
  formatCapital: (value: string | null) => string;
  formatDate: (value: string) => string;
}

function CompanyCard({
  company,
  formatCapital,
  formatDate,
}: CompanyCardProps) {
  return (
    <article className="company-card">
      <div className="company-card-top">
        <div className="company-card-title">
          <div className="company-avatar">
            <Building2 size={20} />
          </div>

          <div>
            <h3>{company.name}</h3>
            <span className="company-number">
              CIN: {company.company_number}
            </span>
          </div>
        </div>

        <span
          className={`match-badge ${
            company.match_type === "Similar match"
              ? "similar-match"
              : "exact-match"
          }`}
        >
          {company.match_type}
        </span>
      </div>

      {company.old_name && (
        <div className="previous-name">
          Previous name: {company.old_name}
        </div>
      )}

      <div className="company-details">
        <div>
          <span>State</span>
          <strong>
            <MapPin size={14} />
            {company.state}
          </strong>
        </div>

        <div>
          <span>Incorporated</span>
          <strong>
            <CalendarDays size={14} />
            {formatDate(company.incorporated)}
          </strong>
        </div>

        <div>
          <span>Paid-up capital</span>
          <strong>{formatCapital(company.paid_up_capital_inr)}</strong>
        </div>

        <div>
          <span>Status</span>
          <strong className="company-status">
            <span />
            {company.status}
          </strong>
        </div>
      </div>
    </article>
  );
}

export default SearchPage;
</CodeBlock>

## Step 2 — Connect it to `App.tsx`

In your existing `App.tsx`:

1. Add this import:

```tsx
import SearchPage from "./pages/SearchPage";
```

2. Replace the entire `dashboard-placeholder` section with:

```tsx
{activePage === "search" ? (
  <SearchPage />
) : (
  <section className="dashboard-placeholder">
    <div className="placeholder-icon">
      <Building2Icon />
    </div>
    <h2>{activePage} coming soon</h2>
    <p>This workspace section is under development.</p>
  </section>
)}
```

Keep the rest of `App.tsx` unchanged.

## Step 3 — Add the search page styling

Append this to the bottom of `src/App.css`:

<CodeBlock language="css" editable>
/* Search page */

.search-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.search-panel,
.filter-section,
.results-section {
  background: white;
  border: 1px solid #e8edf4;
  border-radius: 13px;
}

.search-panel {
  padding: 25px;
}

.search-panel-heading,
.results-heading,
.filter-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.search-panel-heading h2,
.results-heading h2 {
  margin: 0;
  color: #1c2b40;
  font-size: 16px;
}

.search-panel-heading p,
.results-heading p {
  color: #8794a7;
  font-size: 12px;
  margin: 7px 0 0;
}

.search-heading-icon,
.empty-icon {
  display: grid;
  place-items: center;
  background: #edf3ff;
  color: #2563eb;
  border-radius: 10px;
  width: 43px;
  height: 43px;
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid #dce4ef;
  border-radius: 9px;
  height: 54px;
  margin-top: 23px;
  padding: 0 15px;
  transition: border 0.2s, box-shadow 0.2s;
}

.search-input-wrapper:focus-within {
  border-color: #4b82ee;
  box-shadow: 0 0 0 3px #2563eb12;
}

.search-input-icon {
  color: #8190a5;
  flex-shrink: 0;
}

.search-input-wrapper input {
  border: none;
  outline: none;
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: #25354b;
  background: transparent;
}

.search-input-wrapper input::placeholder {
  color: #a2adbc;
}

.clear-search {
  border: none;
  background: transparent;
  color: #8995a6;
  cursor: pointer;
  display: flex;
}

.search-shortcut {
  font-size: 10px;
  color: #9aa6b6;
  white-space: nowrap;
}

.search-helper {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  flex-wrap: wrap;
}

.search-helper span {
  color: #8b98a9;
  font-size: 11px;
}

.search-helper button {
  background: #f3f6fb;
  border: 1px solid #e9eef5;
  border-radius: 5px;
  padding: 5px 9px;
  color: #53647c;
  font-size: 10px;
  cursor: pointer;
}

.search-helper button:hover {
  background: #eaf1ff;
  color: #2563eb;
}

/* Filters */

.filter-section {
  padding: 19px 23px;
}

.filter-heading > div {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #35465d;
  font-size: 13px;
}

.filter-heading > div svg {
  color: #71829a;
}

.clear-filters {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 11px;
  cursor: pointer;
}

.filter-controls {
  display: flex;
  gap: 16px;
  margin-top: 17px;
}

.filter-controls label {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-controls label span {
  color: #77869a;
  font-size: 11px;
  font-weight: 600;
}

.filter-controls select {
  height: 40px;
  border: 1px solid #e1e7ef;
  border-radius: 7px;
  padding: 0 11px;
  outline: none;
  background: white;
  color: #43536a;
  font-size: 12px;
}

.filter-controls select:focus {
  border-color: #4b82ee;
}

/* Results */

.results-section {
  padding: 23px;
}

.results-heading {
  margin-bottom: 18px;
}

.result-count {
  color: #2563eb;
  background: #edf3ff;
  padding: 7px 11px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
}

.company-results {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.company-card {
  border: 1px solid #e9edf3;
  border-radius: 10px;
  padding: 19px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.company-card:hover {
  border-color: #cbd9f1;
  box-shadow: 0 4px 15px #17233808;
}

.company-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.company-card-title {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.company-avatar {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #f0f4fb;
  color: #526b91;
  border-radius: 9px;
}

.company-card-title h3 {
  color: #25354b;
  font-size: 14px;
  margin: 0 0 6px;
}

.company-number {
  font-size: 10px;
  color: #8794a7;
}

.match-badge {
  font-size: 10px;
  padding: 6px 9px;
  border-radius: 5px;
  white-space: nowrap;
}

.exact-match {
  background: #eaf7f0;
  color: #218354;
}

.similar-match {
  background: #fff5e5;
  color: #a66b17;
}

.previous-name {
  margin-top: 12px;
  color: #8290a2;
  font-size: 11px;
}

.company-details {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  border-top: 1px solid #edf0f5;
  margin-top: 17px;
  padding-top: 15px;
}

.company-details > div {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.company-details > div > span {
  font-size: 10px;
  color: #9aa5b4;
}

.company-details strong {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #485970;
  font-size: 11px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.company-details strong svg {
  flex-shrink: 0;
  color: #8796aa;
}

.company-status span {
  width: 7px;
  height: 7px;
  background: #20a36b;
  border-radius: 50%;
}

/* Loading, empty and error states */

.search-message {
  min-height: 190px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #8794a7;
  font-size: 12px;
}

.search-message p {
  margin-top: 13px;
}

.loading-spinner {
  color: #2563eb;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-message h3 {
  color: #35465d;
  font-size: 14px;
  margin: 14px 0 0;
}

.empty-message p {
  color: #8996a8;
  margin-top: 7px;
}

.error-message {
  color: #c24141;
}

/* Pagination */

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid #edf0f5;
  padding-top: 17px;
  margin-top: 20px;
}

.pagination > span {
  font-size: 11px;
  color: #8290a2;
}

.pagination > div {
  display: flex;
  gap: 7px;
}

.pagination button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  background: white;
  border: 1px solid #e1e7ef;
  border-radius: 6px;
  color: #52647d;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination button:not(:disabled):hover {
  background: #edf3ff;
  color: #2563eb;
}

@media (max-width: 650px) {
  .search-panel,
  .filter-section,
  .results-section {
    padding: 16px;
  }

  .filter-controls {
    flex-direction: column;
  }

  .company-details {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .search-shortcut {
    display: none;
  }

  .company-card-top {
    flex-direction: column;
  }

  .results-heading {
    align-items: flex-start;
    gap: 10px;
    flex-direction: column;
  }
}
</CodeBlock>

## Step 4 — Test it

Run:

```bash
npm run dev
```

Make sure your FastAPI backend is also running.

Test these searches:

- `Infosys`
- `TCS`
- A CIN number
- A misspelled company name

Also test the state and status filters and pagination.

**One important implementation detail:** Your search requests are debounced by 300 ms, and `AbortController` cancels outdated requests. The frontend also avoids making API calls until the search contains at least two characters.

Once this works, we'll build the Search History page with locally stored recent queries, without changing your company-search backend.

## You

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

## ChatGPT

Yes, add all three imports at the top of `src/App.tsx`:

```tsx
import { useState } from "react";

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import "./App.css";
```

Then, inside your existing `dashboard-content`, replace the `dashboard-placeholder` section with:

```tsx
{activePage === "search" ? (
  <SearchPage />
) : (
  <section className="dashboard-placeholder">
    <div className="placeholder-icon">
      <Building2Icon />
    </div>
    <h2>{activePage} coming soon</h2>
    <p>This workspace section is under development.</p>
  </section>
)}
```

**Important:** Don't forget to remove the old placeholder section, otherwise you'll see both the placeholder and search interface.

Save the file and check your browser. You should now see the company search bar.

## You

import { useState } from "react";

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("search");

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>
                {activePage === "search"
                  ? "Company Search"
                  : activePage === "history"
                    ? "Search History"
                    : activePage === "companies"
                      ? "Companies"
                      : "Settings"}
              </h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

          <section className="dashboard-placeholder">
            <div className="placeholder-icon">
              <Building2Icon />
            </div>

            <h2>Workspace ready</h2>
            <p>
              Your company search interface will appear here.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

function Building2Icon() {
  return <span>▦</span>;
}

export default App;

## ChatGPT

Your imports are correct. The only issue is that you're still rendering `dashboard-placeholder` instead of `SearchPage`.

Replace your entire `src/App.tsx` with this:

<CodeBlock language="tsx" editable>
import { useState } from "react";

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("search");

  const pageTitles: Record<string, string> = {
    search: "Company Search",
    history: "Search History",
    companies: "Companies",
    settings: "Settings",
  };

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>{pageTitles[activePage] ?? "Dashboard"}</h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

          {activePage === "search" ? (
            <SearchPage />
          ) : (
            <section className="dashboard-placeholder">
              <div className="placeholder-icon">
                <span>▦</span>
              </div>

              <h2>{pageTitles[activePage]} coming soon</h2>
              <p>This workspace section is under development.</p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
</CodeBlock>

**What changed?**

- Removed the old `dashboard-placeholder` for the search page.
- Added `<SearchPage />` when the active page is `search`.
- Kept placeholders for History, Companies and Settings.
- Removed the unnecessary `Building2Icon` function.

Save with `Ctrl + S`. Your search interface should now appear.

## You

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header"; its not detecting

## ChatGPT

Let's diagnose this rather than changing imports randomly. Earlier, your files were named `sidebar.tsx` and `header.tsx`, and we attempted to rename them.

### 1. Run this command from `frontend`

```bash
find src/components -type f
```

### 2. If the files are still lowercase

Run:

```bash
mv src/components/layout/sidebar.tsx src/components/layout/Sidebar.tsx
mv src/components/layout/header.tsx src/components/layout/Header.tsx
```

If Linux says the source files don't exist, don't worry; we'll inspect their actual names first.

### 3. Check the component exports

Both files must have default exports:

At the bottom of `Sidebar.tsx`:

```tsx
export default Sidebar;
```

At the bottom of `Header.tsx`:

```tsx
export default Header;
```

### 4. Verify the exact paths

Run:

```bash
ls -la src/components/layout/
```

Expected:

```text
Header.tsx
Sidebar.tsx
```

**Send me the output of these two commands:**

```bash
find src/components -type f
ls -la src/components/layout/
```

I'll identify the exact issue before we proceed.

## You

(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$ find src/components -type f
src/components/layout/Header.tsx
src/components/layout/Sidebar.tsx
(FileSure) (base) user@acer-one-14z-493:~/GEN_AI_PROJECTS/FileSure/frontend$

## ChatGPT

Good. Your filenames are now correct:

```text
src/components/layout/Header.tsx
src/components/layout/Sidebar.tsx
```

So the imports should resolve.

### 1. Check whether the files contain code

Run:

```bash
wc -l src/components/layout/*.tsx
```

If either file has `0` lines, it's empty. Paste the component code into it.

### 2. Check the exports

Run:

```bash
tail -n 5 src/components/layout/Sidebar.tsx
tail -n 5 src/components/layout/Header.tsx
```

Both should end with:

```tsx
export default Sidebar;
```

and:

```tsx
export default Header;
```

### 3. Restart Vite

```bash
# Stop the current server with Ctrl+C
npm run dev
```

If the error continues, send me the output of those two commands and the exact Vite error.

**Don't rename the files again.** Their paths are correct now.

## You

its working now work on search history section

## ChatGPT

Let's build the **Search History** section properly. It should behave like a real feature, not just display previous searches.

We'll implement:

1. Automatically save successful searches.
2. Store the last 20 searches in browser `localStorage`.
3. Display search query, filters and search date.
4. Click a previous search to run it again.
5. Delete individual entries or clear all history.

The history is browser-specific, not shared between users or devices. No backend or database changes are needed.

## Step 1 — Create the history type

Create `src/types/searchHistory.ts`:

<CodeBlock language="typescript" editable>
export interface SearchHistoryItem {
  id: string;
  query: string;
  state: string;
  status: string;
  searchedAt: string;
}
</CodeBlock>

## Step 2 — Create the history service

Create `src/services/searchHistory.ts`:

<CodeBlock language="typescript" editable>
import type { SearchHistoryItem } from "../types/searchHistory";

const STORAGE_KEY = "filesure_search_history";
const MAX_HISTORY = 20;

export function getSearchHistory(): SearchHistoryItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is SearchHistoryItem =>
        item !== null &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.query === "string" &&
        typeof item.state === "string" &&
        typeof item.status === "string" &&
        typeof item.searchedAt === "string",
    );
  } catch {
    return [];
  }
}

export function saveSearchHistory(
  query: string,
  state = "",
  status = "",
): SearchHistoryItem[] {
  const history = getSearchHistory();

  const newEntry: SearchHistoryItem = {
    id: crypto.randomUUID(),
    query: query.trim(),
    state,
    status,
    searchedAt: new Date().toISOString(),
  };

  // Avoid consecutive duplicate searches with identical filters.
  const filtered = history.filter(
    (item) =>
      !(
        item.query.toLowerCase() === query.trim().toLowerCase() &&
        item.state === state &&
        item.status === status
      ),
  );

  const updated = [newEntry, ...filtered].slice(0, MAX_HISTORY);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  return updated;
}

export function deleteSearchHistoryItem(
  id: string,
): SearchHistoryItem[] {
  const updated = getSearchHistory().filter(
    (item) => item.id !== id,
  );

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  return updated;
}

export function clearSearchHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}
</CodeBlock>

## Step 3 — Create the Search History component

Create `src/components/search/SearchHistory.tsx`:

<CodeBlock language="tsx" editable>
import {
  Clock,
  Search,
  Trash2,
  RotateCcw,
  MapPin,
  Filter,
} from "lucide-react";

import type { SearchHistoryItem } from "../../types/searchHistory";

interface SearchHistoryProps {
  history: SearchHistoryItem[];
  onSearchAgain: (item: SearchHistoryItem) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

function SearchHistory({
  history,
  onSearchAgain,
  onDelete,
  onClear,
}: SearchHistoryProps) {
  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown date";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <section className="history-page">
      <div className="history-toolbar">
        <div>
          <h2>Recent searches</h2>
          <p>
            Your previous company registry searches.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            className="history-clear-button"
            onClick={onClear}
          >
            <Trash2 size={15} />
            Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <Clock size={27} />
          </div>

          <h3>No search history yet</h3>

          <p>
            Your successful company searches will appear here.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((item) => (
            <article className="history-card" key={item.id}>
              <div className="history-card-icon">
                <Search size={19} />
              </div>

              <div className="history-card-content">
                <h3>{item.query}</h3>

                <div className="history-meta">
                  <span>
                    <Clock size={13} />
                    {formatDate(item.searchedAt)}
                  </span>

                  {item.state && (
                    <span>
                      <MapPin size={13} />
                      {item.state}
                    </span>
                  )}

                  {item.status && (
                    <span>
                      <Filter size={13} />
                      {item.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="history-card-actions">
                <button
                  type="button"
                  className="history-retry-button"
                  onClick={() => onSearchAgain(item)}
                  title="Run this search again"
                >
                  <RotateCcw size={15} />
                  Search again
                </button>

                <button
                  type="button"
                  className="history-delete-button"
                  onClick={() => onDelete(item.id)}
                  title="Delete search"
                  aria-label={`Delete ${item.query} from history`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default SearchHistory;
</CodeBlock>

## Step 4 — Add history styling

Append this to `src/App.css`:

<CodeBlock language="css" editable>
/* Search history */

.history-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.history-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.history-toolbar h2 {
  color: #263449;
  font-size: 16px;
  margin: 0;
}

.history-toolbar p {
  color: #8996a8;
  font-size: 12px;
  margin-top: 7px;
}

.history-clear-button {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 12px;
  border: 1px solid #f0dada;
  border-radius: 7px;
  background: white;
  color: #c14d4d;
  font-size: 11px;
  cursor: pointer;
}

.history-clear-button:hover {
  background: #fff5f5;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 17px;
  background: white;
  border: 1px solid #e8edf4;
  border-radius: 10px;
  transition: border-color 0.2s;
}

.history-card:hover {
  border-color: #cbd9f1;
}

.history-card-icon {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #edf3ff;
  color: #2563eb;
}

.history-card-content {
  flex: 1;
  min-width: 0;
}

.history-card-content h3 {
  color: #263449;
  font-size: 13px;
  margin: 0 0 8px;
}

.history-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 13px;
}

.history-meta span {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #8b98a9;
  font-size: 10px;
}

.history-card-actions {
  display: flex;
  align-items: center;
  gap: 9px;
}

.history-retry-button {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  background: #edf3ff;
  border: none;
  border-radius: 6px;
  color: #2563eb;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.history-retry-button:hover {
  background: #dfeaff;
}

.history-delete-button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid #e9edf3;
  background: white;
  color: #8996a8;
  border-radius: 6px;
  cursor: pointer;
}

.history-delete-button:hover {
  color: #c14d4d;
  background: #fff5f5;
}

.history-empty {
  min-height: 290px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: white;
  border: 1px solid #e8edf4;
  border-radius: 12px;
}

.history-empty-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  background: #edf3ff;
  color: #2563eb;
  border-radius: 12px;
}

.history-empty h3 {
  color: #35465d;
  font-size: 14px;
  margin: 17px 0 5px;
}

.history-empty p {
  color: #8996a8;
  font-size: 12px;
}

@media (max-width: 650px) {
  .history-card {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .history-card-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .history-toolbar {
    align-items: flex-start;
  }
}
</CodeBlock>

## Step 5 — Connect history to the dashboard

We need to connect three things: `App.tsx`, `SearchPage.tsx`, and `SearchHistory.tsx`.

First, in `App.tsx`, add these imports:

```tsx
import { useState } from "react";

import SearchHistory from "./components/search/SearchHistory";

import {
  getSearchHistory,
  deleteSearchHistoryItem,
  clearSearchHistory,
} from "./services/searchHistory";

import type { SearchHistoryItem } from "./types/searchHistory";
```

Inside `App()`, add these states and handlers:

```tsx
const [history, setHistory] = useState<SearchHistoryItem[]>(
  () => getSearchHistory(),
);

const [historySelection, setHistorySelection] =
  useState<SearchHistoryItem | null>(null);

function handleSearchAgain(item: SearchHistoryItem) {
  setHistorySelection(item);
  setActivePage("search");
}

function handleDeleteHistory(id: string) {
  setHistory((current) => {
    const updated = current.filter((item) => item.id !== id);
    deleteSearchHistoryItem(id);
    return updated;
  });
}

function handleClearHistory() {
  clearSearchHistory();
  setHistory([]);
}
```

Now replace your current conditional page rendering with:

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
    <div className="placeholder-icon">
      <span>▦</span>
    </div>
    <h2>{pageTitles[activePage]} coming soon</h2>
    <p>This workspace section is under development.</p>
  </section>
)}
```

## Step 6 — Connect successful searches to history

In `SearchPage.tsx`, make these changes.

Add the imports:

```tsx
import { saveSearchHistory } from "../services/searchHistory";
import type { SearchHistoryItem } from "../types/searchHistory";
```

Add the props:

```tsx
interface SearchPageProps {
  initialSearch: SearchHistoryItem | null;
  onSearchCompleted: (history: SearchHistoryItem[]) => void;
}
```

Change the component declaration:

```tsx
function SearchPage({
  initialSearch,
  onSearchCompleted,
}: SearchPageProps) {
```

Add this effect inside the component, after the existing state declarations:

```tsx
useEffect(() => {
  if (!initialSearch) return;

  setQuery(initialSearch.query);
  setSelectedState(initialSearch.state);
  setSelectedStatus(initialSearch.status);
  setPage(1);
}, [initialSearch]);
```

Finally, inside `performSearch()`, immediately after:

```tsx
setResults(data);
```

Add:

```tsx
onSearchCompleted(
  saveSearchHistory(
    debouncedQuery,
    selectedState,
    selectedStatus,
  ),
);
```

Also update the search effect dependency array to include `onSearchCompleted`. To avoid unnecessary effect reruns, wrap `setHistory` in `App.tsx` with `useCallback`:

```tsx
import { useCallback } from "react";

const handleSearchCompleted = useCallback(
  (updatedHistory: SearchHistoryItem[]) => {
    setHistory(updatedHistory);
  },
  [],
);
```

Then pass:

```tsx
onSearchCompleted={handleSearchCompleted}
```

---

**One important detail:** `SearchPage` now accepts props, so it must be rendered with both `initialSearch` and `onSearchCompleted`, as shown above.

After completing these changes, run:

```bash
npm run build
npm run lint
```

Test by searching for a company, opening Search History, clicking Search again, and deleting an entry.

## You

import { useState } from "react";

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import SearchHistory from "./components/search/SearchHistory";

import {
  getSearchHistory,
  deleteSearchHistoryItem,
  clearSearchHistory,
} from "./services/searchHistory";

import type { SearchHistoryItem } from "./types/searchHistory";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("search");

  const pageTitles: Record<string, string> = {
    search: "Company Search",
    history: "Search History",
    companies: "Companies",
    settings: "Settings",
  };

  const [history, setHistory] = useState<SearchHistoryItem[]>(
  () => getSearchHistory(),
);

const [historySelection, setHistorySelection] =
  useState<SearchHistoryItem | null>(null);

function handleSearchAgain(item: SearchHistoryItem) {
  setHistorySelection(item);
  setActivePage("search");
}

function handleDeleteHistory(id: string) {
  setHistory((current) => {
    const updated = current.filter((item) => item.id !== id);
    deleteSearchHistoryItem(id);
    return updated;
  });
}

function handleClearHistory() {
  clearSearchHistory();
  setHistory([]);
}

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>{pageTitles[activePage] ?? "Dashboard"}</h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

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
                <div className="placeholder-icon">
                  <span>▦</span>
                </div>
                <h2>{pageTitles[activePage]} coming soon</h2>
                <p>This workspace section is under development.</p>
              </section>
            )}
        </div>
      </main>
    </div>
  );
}

export default App;
 there is nothing like searchPage.tsx

## ChatGPT

You're right. We haven't created `SearchPage.tsx` in your project yet. Let's create it now.

Your current `App.tsx` already imports it, so we just need to create the missing file.

### 1. Create the file

From your `frontend` directory:

```bash
mkdir -p src/pages
touch src/pages/SearchPage.tsx
```

### 2. Paste this code into `src/pages/SearchPage.tsx`

This version includes the existing search functionality and integrates search history.

<CodeBlock language="tsx" editable>
import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Building2,
  MapPin,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
} from "lucide-react";

import {
  searchCompanies,
  getCompanyFilters,
} from "../services/companyApi";

import { saveSearchHistory } from "../services/searchHistory";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "../types/company";

import type { SearchHistoryItem } from "../types/searchHistory";

interface SearchPageProps {
  initialSearch: SearchHistoryItem | null;
  onSearchCompleted: (history: SearchHistoryItem[]) => void;
}

function SearchPage({
  initialSearch,
  onSearchCompleted,
}: SearchPageProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [filters, setFilters] = useState<CompanyFilters>({
    states: [],
    statuses: [],
  });

  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [results, setResults] = useState<CompanySearchResponse | null>(null);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(true);
  const [error, setError] = useState("");

  // Restore a previously selected search.
  useEffect(() => {
    if (!initialSearch) return;

    setQuery(initialSearch.query);
    setSelectedState(initialSearch.state);
    setSelectedStatus(initialSearch.status);
    setPage(1);
  }, [initialSearch]);

  // Load filter options.
  useEffect(() => {
    let active = true;

    async function loadFilters() {
      try {
        const data = await getCompanyFilters();

        if (active) setFilters(data);
      } catch {
        if (active) {
          setError("Unable to load company filters.");
        }
      } finally {
        if (active) setFilterLoading(false);
      }
    }

    loadFilters();

    return () => {
      active = false;
    };
  }, []);

  // Debounce input.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Search companies.
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults(null);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function performSearch() {
      setLoading(true);
      setError("");

      try {
        const data = await searchCompanies(
          {
            q: debouncedQuery,
            state: selectedState || undefined,
            status: selectedStatus || undefined,
            page,
            limit: 20,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResults(data);

        // Save only successful searches.
        onSearchCompleted(
          saveSearchHistory(
            debouncedQuery,
            selectedState,
            selectedStatus,
          ),
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while searching.",
        );

        setResults(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    performSearch();

    return () => controller.abort();
  }, [
    debouncedQuery,
    selectedState,
    selectedStatus,
    page,
    onSearchCompleted,
  ]);

  function clearFilters() {
    setSelectedState("");
    setSelectedStatus("");
    setPage(1);
  }

  function formatCapital(value: string | null) {
    if (!value) return "Not available";

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "Not available";

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  function formatDate(value: string) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const hasActiveFilters = Boolean(selectedState || selectedStatus);

  return (
    <div className="search-page">
      <section className="search-panel">
        <div className="search-panel-heading">
          <div>
            <h2>Find a registered company</h2>
            <p>
              Search by company name, CIN, or previous company name.
            </p>
          </div>

          <div className="search-heading-icon">
            <Building2 size={21} />
          </div>
        </div>

        <div className="search-input-wrapper">
          <Search size={20} className="search-input-icon" />

          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter company name or CIN..."
            aria-label="Search companies"
          />

          {query && (
            <button
              type="button"
              className="clear-search"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="search-helper">
          <span>Examples:</span>
          {["Infosys", "TCS", "Reliance"].map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setQuery(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </section>

      <section className="filter-section">
        <div className="filter-heading">
          <div>
            <SlidersHorizontal size={17} />
            <strong>Refine results</strong>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="filter-controls">
          <label>
            <span>State</span>
            <select
              value={selectedState}
              onChange={(event) => {
                setSelectedState(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All states</option>
              {filters.states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Company status</span>
            <select
              value={selectedStatus}
              onChange={(event) => {
                setSelectedStatus(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All statuses</option>
              {filters.statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="results-section">
        <div className="results-heading">
          <div>
            <h2>Search results</h2>
            <p>
              {debouncedQuery.length >= 2
                ? `Results matching "${debouncedQuery}"`
                : "Your matching companies will appear here."}
            </p>
          </div>

          {results && (
            <span className="result-count">
              {results.total.toLocaleString("en-IN")} companies found
            </span>
          )}
        </div>

        {loading && (
          <div className="search-message">
            <LoaderCircle className="loading-spinner" size={25} />
            <p>Searching company registry...</p>
          </div>
        )}

        {!loading && error && (
          <div className="search-message error-message">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && debouncedQuery.length < 2 && (
          <div className="search-message empty-message">
            <div className="empty-icon">
              <Search size={26} />
            </div>
            <h3>Start your company search</h3>
            <p>
              Enter at least two characters to find registered companies.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          debouncedQuery.length >= 2 &&
          results &&
          results.items.length === 0 && (
            <div className="search-message empty-message">
              <div className="empty-icon">
                <Building2 size={26} />
              </div>
              <h3>No companies found</h3>
              <p>Try another company name or adjust your filters.</p>
            </div>
          )}

        {!loading && results && results.items.length > 0 && (
          <div className="company-results">
            {results.items.map((company) => (
              <CompanyCard
                key={company.company_number}
                company={company}
                formatCapital={formatCapital}
                formatDate={formatDate}
              />
            ))}
          </div>
        )}

        {!loading && results && results.total_pages > 1 && (
          <div className="pagination">
            <span>
              Page {results.page} of {results.total_pages}
            </span>

            <div>
              <button
                type="button"
                disabled={!results.has_previous}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                disabled={!results.has_next}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface CompanyCardProps {
  company: Company;
  formatCapital: (value: string | null) => string;
  formatDate: (value: string) => string;
}

function CompanyCard({
  company,
  formatCapital,
  formatDate,
}: CompanyCardProps) {
  return (
    <article className="company-card">
      <div className="company-card-top">
        <div className="company-card-title">
          <div className="company-avatar">
            <Building2 size={20} />
          </div>

          <div>
            <h3>{company.name}</h3>
            <span className="company-number">
              CIN: {company.company_number}
            </span>
          </div>
        </div>

        <span
          className={`match-badge ${
            company.match_type === "Similar match"
              ? "similar-match"
              : "exact-match"
          }`}
        >
          {company.match_type}
        </span>
      </div>

      {company.old_name && (
        <div className="previous-name">
          Previous name: {company.old_name}
        </div>
      )}

      <div className="company-details">
        <div>
          <span>State</span>
          <strong>
            <MapPin size={14} />
            {company.state}
          </strong>
        </div>

        <div>
          <span>Incorporated</span>
          <strong>
            <CalendarDays size={14} />
            {formatDate(company.incorporated)}
          </strong>
        </div>

        <div>
          <span>Paid-up capital</span>
          <strong>{formatCapital(company.paid_up_capital_inr)}</strong>
        </div>

        <div>
          <span>Status</span>
          <strong className="company-status">
            <span />
            {company.status}
          </strong>
        </div>
      </div>
    </article>
  );
}

export default SearchPage;
</CodeBlock>

### 3. Important: stabilize the history callback

In `App.tsx`, add `useCallback` to the React import:

```tsx
import { useCallback, useState } from "react";
```

Inside `App()`, add:

```tsx
const handleSearchCompleted = useCallback(
  (updatedHistory: SearchHistoryItem[]) => {
    setHistory(updatedHistory);
  },
  [],
);
```

Then change the SearchPage prop to:

```tsx
onSearchCompleted={handleSearchCompleted}
```

This prevents the search effect from repeatedly running just because the parent rendered again.

### 4. Test

```bash
npm run build
npm run lint
```

Then search for `Infosys`, click **Search History**, and check whether it appears.

**One improvement we'll make later:** currently, changing pages can record the same search again. We can refine this so history records a new entry only when the user submits a new search or changes filters, not when navigating between result pages.

## You

sorry searcchpage exists 
import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Building2,
  MapPin,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
} from "lucide-react";

import {
  searchCompanies,
  getCompanyFilters,
} from "../services/companyApi";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "../types/company";

function SearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [filters, setFilters] = useState<CompanyFilters>({
    states: [],
    statuses: [],
  });

  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [results, setResults] = useState<CompanySearchResponse | null>(null);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(true);
  const [error, setError] = useState("");

  // Load filter options once when the page mounts.
  useEffect(() => {
    let active = true;

    async function loadFilters() {
      try {
        const data = await getCompanyFilters();

        if (active) {
          setFilters(data);
        }
      } catch {
        if (active) {
          setError("Unable to load company filters.");
        }
      } finally {
        if (active) {
          setFilterLoading(false);
        }
      }
    }

    loadFilters();

    return () => {
      active = false;
    };
  }, []);

  // Debounce search input.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch search results.
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults(null);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function performSearch() {
      setLoading(true);
      setError("");

      try {
        const data = await searchCompanies(
          {
            q: debouncedQuery,
            state: selectedState || undefined,
            status: selectedStatus || undefined,
            page,
            limit: 20,
          },
          controller.signal,
        );

        setResults(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while searching.",
        );
        setResults(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    performSearch();

    return () => controller.abort();
  }, [debouncedQuery, selectedState, selectedStatus, page]);

  function clearFilters() {
    setSelectedState("");
    setSelectedStatus("");
    setPage(1);
  }

  function formatCapital(value: string | null) {
    if (!value) return "Not available";

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "Not available";

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  function formatDate(value: string) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const hasActiveFilters = Boolean(selectedState || selectedStatus);

  return (
    <div className="search-page">
      <section className="search-panel">
        <div className="search-panel-heading">
          <div>
            <h2>Find a registered company</h2>
            <p>
              Search by company name, CIN, or previous company name.
            </p>
          </div>

          <div className="search-heading-icon">
            <Building2 size={21} />
          </div>
        </div>

        <div className="search-input-wrapper">
          <Search size={20} className="search-input-icon" />

          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter company name or CIN..."
            aria-label="Search companies"
          />

          {query && (
            <button
              type="button"
              className="clear-search"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}

          <span className="search-shortcut">Company Registry</span>
        </div>

        <div className="search-helper">
          <span>Examples:</span>
          <button onClick={() => setQuery("Infosys")}>Infosys</button>
          <button onClick={() => setQuery("TCS")}>TCS</button>
          <button onClick={() => setQuery("Reliance")}>Reliance</button>
        </div>
      </section>

      <section className="filter-section">
        <div className="filter-heading">
          <div>
            <SlidersHorizontal size={17} />
            <strong>Refine results</strong>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="filter-controls">
          <label>
            <span>State</span>
            <select
              value={selectedState}
              onChange={(event) => {
                setSelectedState(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All states</option>
              {filters.states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Company status</span>
            <select
              value={selectedStatus}
              onChange={(event) => {
                setSelectedStatus(event.target.value);
                setPage(1);
              }}
              disabled={filterLoading}
            >
              <option value="">All statuses</option>
              {filters.statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="results-section">
        <div className="results-heading">
          <div>
            <h2>Search results</h2>
            <p>
              {debouncedQuery.length >= 2
                ? `Results matching "${debouncedQuery}"`
                : "Your matching companies will appear here."}
            </p>
          </div>

          {results && (
            <span className="result-count">
              {results.total.toLocaleString("en-IN")} companies found
            </span>
          )}
        </div>

        {loading && (
          <div className="search-message">
            <LoaderCircle className="loading-spinner" size={25} />
            <p>Searching company registry...</p>
          </div>
        )}

        {!loading && error && (
          <div className="search-message error-message">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && debouncedQuery.length < 2 && (
          <div className="search-message empty-message">
            <div className="empty-icon">
              <Search size={26} />
            </div>
            <h3>Start your company search</h3>
            <p>
              Enter at least two characters to find registered companies.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          debouncedQuery.length >= 2 &&
          results &&
          results.items.length === 0 && (
            <div className="search-message empty-message">
              <div className="empty-icon">
                <Building2 size={26} />
              </div>
              <h3>No companies found</h3>
              <p>Try another company name or adjust your filters.</p>
            </div>
          )}

        {!loading &&
          results &&
          results.items.length > 0 && (
            <div className="company-results">
              {results.items.map((company: Company) => (
                <CompanyCard
                  key={company.company_number}
                  company={company}
                  formatCapital={formatCapital}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

        {!loading && results && results.total_pages > 1 && (
          <div className="pagination">
            <span>
              Page {results.page} of {results.total_pages}
            </span>

            <div>
              <button
                type="button"
                disabled={!results.has_previous}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                disabled={!results.has_next}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface CompanyCardProps {
  company: Company;
  formatCapital: (value: string | null) => string;
  formatDate: (value: string) => string;
}

function CompanyCard({
  company,
  formatCapital,
  formatDate,
}: CompanyCardProps) {
  return (
    <article className="company-card">
      <div className="company-card-top">
        <div className="company-card-title">
          <div className="company-avatar">
            <Building2 size={20} />
          </div>

          <div>
            <h3>{company.name}</h3>
            <span className="company-number">
              CIN: {company.company_number}
            </span>
          </div>
        </div>

        <span
          className={`match-badge ${
            company.match_type === "Similar match"
              ? "similar-match"
              : "exact-match"
          }`}
        >
          {company.match_type}
        </span>
      </div>

      {company.old_name && (
        <div className="previous-name">
          Previous name: {company.old_name}
        </div>
      )}

      <div className="company-details">
        <div>
          <span>State</span>
          <strong>
            <MapPin size={14} />
            {company.state}
          </strong>
        </div>

        <div>
          <span>Incorporated</span>
          <strong>
            <CalendarDays size={14} />
            {formatDate(company.incorporated)}
          </strong>
        </div>

        <div>
          <span>Paid-up capital</span>
          <strong>{formatCapital(company.paid_up_capital_inr)}</strong>
        </div>

        <div>
          <span>Status</span>
          <strong className="company-status">
            <span />
            {company.status}
          </strong>
        </div>
      </div>
    </article>
  );
}

export default SearchPage;

## ChatGPT

Got it! Your existing `SearchPage.tsx` is clear. **Don't replace it.** We need to integrate search history into this existing component while preserving your working search, filters, debounce, and pagination.

There are only two changes needed in this file.

### Step 1: Add the history imports

At the top of `SearchPage.tsx`, add:

```tsx
import { saveSearchHistory } from "../services/searchHistory";
import type { SearchHistoryItem } from "../types/searchHistory";
```

### Step 2: Update the component props

Currently, you have:

```tsx
function SearchPage() {
```

Replace it with:

```tsx
interface SearchPageProps {
  initialSearch: SearchHistoryItem | null;
  onSearchCompleted: (history: SearchHistoryItem[]) => void;
}

function SearchPage({
  initialSearch,
  onSearchCompleted,
}: SearchPageProps) {
```

This allows the dashboard to:
- Send a previous search into this component when the user clicks **Search again**.
- Receive updated search history after a successful search.

**One important detail:** Your current search effect also runs when the page changes. We should save history only for a new search/filter combination, not every pagination click.

Let's make these changes first. Then I'll show you how to modify the search effect without disturbing the existing API functionality.

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)