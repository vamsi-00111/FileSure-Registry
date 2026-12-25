# Build Company Search (6)

> Conversation link : https://chatgpt.com/c/6b2bbcec-2934-83ee-bb45-6a57258854a6
> Model : GPT 6 mini
> Created : Dec 23, 2026, 5:52 PM
> Updated : Dec 24, 2026, 12:52 PM
> Messages : 21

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

## You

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
import type { SearchHistoryItem } from "../types/searchHistory";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "../types/company";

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

Your changes are correct so far. Now we need to connect the actual search operation to the history service.

We'll make three small additions. Your existing search UI and API call will remain unchanged.

### Step 3: Load a search from history

First, update the React import to include `useRef`:

```tsx
import { useEffect, useRef, useState } from "react";
```

Then, inside `SearchPage`, just after your state declarations, add:

```tsx
// Prevent duplicate history entries during pagination or repeated effects.
const lastSavedSearch = useRef("");
```

Add this effect below your state declarations:

```tsx
// Restore a previous search when selected from Search History.
useEffect(() => {
  if (!initialSearch) return;

  setQuery(initialSearch.query);
  setSelectedState(initialSearch.state);
  setSelectedStatus(initialSearch.status);
  setPage(1);
}, [initialSearch]);
```

This restores the query and filters when someone clicks **Search again**.

### Step 4: Save successful searches

Inside your existing `performSearch()` function, find:

```tsx
setResults(data);
```

Immediately below it, add:

```tsx
// Save only the first page of a new search/filter combination.
if (page === 1) {
  const searchKey = JSON.stringify([
    debouncedQuery,
    selectedState,
    selectedStatus,
  ]);

  if (lastSavedSearch.current !== searchKey) {
    lastSavedSearch.current = searchKey;

    const updatedHistory = saveSearchHistory(
      debouncedQuery,
      selectedState,
      selectedStatus,
    );

    onSearchCompleted(updatedHistory);
  }
}
```

Finally, update the search effect's dependency array from:

```tsx
}, [debouncedQuery, selectedState, selectedStatus, page]);
```

to:

```tsx
}, [
  debouncedQuery,
  selectedState,
  selectedStatus,
  page,
  onSearchCompleted,
]);
```

### Step 5: Test it

Run:

```bash
npm run build
```

Then test these actions:

1. Search for `Infosys`.
2. Search for `TCS`.
3. Apply a state filter and search again.
4. Navigate to page 2.
5. Open Search History and click **Search again** on Infosys.

Expected behavior: successful searches appear in history, pagination doesn't create duplicate entries, and Search again restores the previous query and filters.

**Note:** Your `App.tsx` can pass `setHistory` directly as `onSearchCompleted`. React state setters are already stable; you don't need `useCallback`.

Once this works, we'll improve the history UI and handle edge cases such as browser storage failures.

## You

can u like updated version

## ChatGPT

Yes. Replace your existing `src/pages/SearchPage.tsx` with this complete updated version. I've integrated search history while preserving your existing search, filters, pagination, and company cards.

<CodeBlock language="tsx" editable>
import { useEffect, useRef, useState } from "react";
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
import type { SearchHistoryItem } from "../types/searchHistory";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "../types/company";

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

  // Prevent duplicate history entries for the same search.
  const lastSavedSearch = useRef("");

  // Restore a previous search from Search History.
  useEffect(() => {
    if (!initialSearch) return;

    setQuery(initialSearch.query);
    setSelectedState(initialSearch.state);
    setSelectedStatus(initialSearch.status);
    setPage(1);

    // Allow this restored search to be recorded again.
    lastSavedSearch.current = "";
  }, [initialSearch]);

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

        if (controller.signal.aborted) return;

        setResults(data);

        // Save only successful first-page searches.
        // Pagination should not create another history entry.
        if (page === 1) {
          const searchKey = JSON.stringify([
            debouncedQuery,
            selectedState,
            selectedStatus,
          ]);

          if (lastSavedSearch.current !== searchKey) {
            lastSavedSearch.current = searchKey;

            const updatedHistory = saveSearchHistory(
              debouncedQuery,
              selectedState,
              selectedStatus,
            );

            onSearchCompleted(updatedHistory);
          }
        }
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

### Important

Your `App.tsx` should pass the props like this:

```tsx
<SearchPage
  initialSearch={historySelection}
  onSearchCompleted={setHistory}
/>
```

One detail: this implementation records successful searches on page 1 and avoids duplicate entries for repeated effects. It uses browser `localStorage`, so history is local to each browser rather than shared across users.

After replacing the file, run:

```bash
npm run build
```

If the build succeeds, test searching, pagination, and Search again from history.

## You

whats pagination means

## ChatGPT

**Pagination** means splitting a large set of results into smaller pages instead of displaying everything at once.

For example, suppose your FileSure database has **500 companies matching a search**.

Instead of displaying all 500 companies together:

<box border radius="lg" padding={3} gap={3}>
  **Without pagination**
  <title size="xl" color="danger" tabularNums>500 companies</title>
  All 500 results are loaded and displayed together.
  <divider color="subtle"/>
  **With pagination (your current implementation)**
  <title size="xl" color="success" tabularNums>20 companies</title>
  Only 20 results are displayed per page.
  <row align="center" justify="between">
    <text color="secondary" size="sm">Page 1 of 25</text>
    <row gap={2}>
      <badge color="secondary">Previous</badge>
      <badge color="info">1</badge>
      <badge color="secondary">2</badge>
      <badge color="secondary">3</badge>
      <badge color="secondary">Next →</badge>
    </row>
  </row>
</box>

### How it works in your FileSure project

Your frontend sends these parameters to FastAPI:

```python
{
    "q": "Infosys",
    "page": 1,
    "limit": 20
}
```

- `page`: Which page of results you want.
- `limit`: How many companies you want per page.

Your backend calculates the SQL offset:

\[
\text{OFFSET} = (\text{page}-1)\times\text{limit}
\]

| Page | OFFSET | Companies |
|---|---:|---|
| 1 | 0 | 1–20 |
| 2 | 20 | 21–40 |
| 3 | 40 | 41–60 |
| 4 | 60 | 61–80 |

### Why pagination is useful

1. **Performance:** Avoids loading hundreds or thousands of records at once.
2. **Memory:** Reduces the amount of data the frontend needs to render.
3. **User experience:** Makes results easier to browse.
4. **Database efficiency:** Fetches only the requested subset of records.

**In your current code**, this is the pagination control:

```tsx
<button
  disabled={!results.has_next}
  onClick={() => setPage((current) => current + 1)}
>
  <ChevronRight size={18} />
</button>
```

Clicking Next increments `page`, which triggers another API request for the next 20 companies.

**Important:** Pagination does not mean your database only contains 20 companies. It means the frontend displays 20 at a time.

## You

whats companies block would do

## ChatGPT

In your FileSure dashboard, the **Companies** block in the sidebar should represent a dedicated workspace for exploring and managing company records.

Currently, your Company Search page is designed for finding companies by name, CIN, previous name, and filters.

The Companies page should serve a different purpose.

## What the Companies section could do

<box border radius="lg" gap={3} padding={3}>
  <row align="center" justify="between">
    **Companies**
    <badge color="success">Proposed design</badge>
  </row>
  <grid columns={2} gap={2}>
    <grid-item>
      <box background="surface-secondary" radius="md" padding={3}>
        <icon name="building-2" color="secondary" size="xl"/>
        <title size="xl" tabularNums>5,000</title>
        <text color="secondary" size="xs">Total companies</text>
      </box>
    </grid-item>
    <grid-item>
      <box background="surface-secondary" radius="md" padding={3}>
        <icon name="check-circle" color="success" size="xl"/>
        <title size="xl" tabularNums>4,200</title>
        <text color="secondary" size="xs">Active companies</text>
      </box>
    </grid-item>
  </grid>
  **Company directory**

  | Company | CIN | Status |
  |---|---|---|
  | Infosys Ltd | U85110... | Active |
  | TCS Ltd | U22210... | Active |
  | Reliance Ltd | U17110... | Active |

  <text color="secondary" size="xs">Illustrative data, not live database results.</text>
</box>

### Features I recommend

1. **Company directory** – Browse all companies in your database with pagination.
2. **Advanced filtering** – Filter by state, company status, incorporation date, and capital.
3. **Company details** – Click a company to see its complete registration information.
4. **Sorting** – Sort by company name, incorporation date, or paid-up capital.
5. **Export** – Download filtered company records as CSV or Excel.

### Difference between the three sections

| Section | Purpose |
|---|---|
| Company Search | Find a particular company quickly. |
| Search History | Revisit previous searches. |
| Companies | Browse and explore the company database. |

### My recommendation

Build the Companies section as a **Company Directory**, with a proper data table, filters, sorting, pagination, and a company-details view.

This will make FileSure feel more like a real registry platform rather than just a search application.

We should also reuse your existing FastAPI company services instead of creating duplicate database logic.

## You

lets do it

## ChatGPT

Let's build the **FileSure Company Directory** step by step.

We'll make it a proper registry workspace, not just another search page.

### What we're building

<box border radius="lg" padding={3} gap={3}>
  **Companies — Directory**
  <row align="center" gap={2}>
    <box flex="1" background="surface-secondary" radius="md" padding={2}>
      <icon name="building-2" color="secondary"/>
      **All companies**
      <text color="secondary" size="xs">Total records</text>
    </box>
    <box flex="1" background="surface-secondary" radius="md" padding={2}>
      <icon name="check-circle" color="success"/>
      **Active**
      <text color="secondary" size="xs">Company status</text>
    </box>
  </row>
  <box border radius="md" padding={2} gap={2}>
    <row align="center" justify="between">
      **Company directory**
      <badge>Paginated</badge>
    </row>
    <text color="secondary" size="xs">Search by name or CIN · Filter by state and status</text>
    | Company | State | Status |
    |---|---|---|
    | Infosys Ltd | Karnataka | Active |
    | TCS Ltd | Maharashtra | Active |
    | Reliance Ltd | Maharashtra | Active |
    <text color="secondary" size="xs">Illustrative layout only.</text>
  </box>
  <text color="secondary" size="xs">We'll also add sorting, company details and export later.</text>
</box>

### Implementation order

1. Backend API to retrieve company records without requiring a search query.
2. React API service and TypeScript types.
3. Company Directory page and table.
4. Filters, sorting and pagination.
5. Company details view.
6. CSV/Excel export.

We'll reuse your existing PostgreSQL connection, company models and filter logic.

### Step 1 — Backend

Open:

```bash
cd ~/GEN_AI_PROJECTS/FileSure
```

Please paste your current:

`app/api/routes/companies.py`

I'll update it to support directory listing without breaking your existing company search and filters.

## You

next

## ChatGPT

Before writing the directory endpoint, let's inspect your existing backend structure so we don't duplicate functionality.

Run this from your FileSure root:

```bash
cat app/api/routes/companies.py
```

Also show your existing search service:

```bash
cat app/services/company_search.py
```

Paste both outputs here. I'll build the directory endpoint using your existing database connection and query patterns, keeping your current search API intact.

## You

from unittest import result

from fastapi import APIRouter, HTTPException, Query

from app.schemas.search import CompanySearchResponse
from app.services.company_search import search_companies
from app.services.company_filters import get_company_filters
from app.services.search_cache import (
    make_search_cache_key,
    get_cached_search,
    set_cached_search,
)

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
        cache_key = make_search_cache_key(
        query=q,
        state=state,
        status=status,
        page=page,
        limit=limit,
)

        # 1. Check cache first.
        cached_result = get_cached_search(cache_key)

        if cached_result is not None:
            return cached_result
        
        result= search_companies(
            query=q,
            state=state,
            status=status,
            page=page,
            limit=limit,
        )
        set_cached_search(cache_key, result)

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

@router.get("/filters")
def get_company_filter_options():
    try:
        return get_company_filters()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve company filters.",
        ) from exc

## ChatGPT

Good. Your current routes are clean enough to extend. We'll preserve `/search` and `/filters` and add a separate directory endpoint.

First, one small cleanup: you have an unnecessary import:

```python
from unittest import result
```

Remove it. Also, rename your local variable `result` to `search_result` to avoid confusion.

## Step 2 — Create the directory service

Create:

```bash
touch app/services/company_directory.py
```

The directory service will retrieve all companies with pagination and optional filters, without requiring a search query.

Before writing the SQL, I need to confirm the exact database column names and connection pattern.

Please paste:

```bash
cat app/services/company_search.py
cat app/database/connection.py
```

Then I'll give you the directory service using your existing database conventions, rather than introducing a second database implementation.

## You

import re
import math

from psycopg import connect
from psycopg.rows import dict_row

from database.connection import get_connection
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
                c.company_number %% i.normalized_query
            OR  c.name %%> i.search_query
            OR  c.old_name %%> i.search_query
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

    with get_connection() as conn:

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

## ChatGPT

Great. Your search service already establishes the database pattern we need:

- `get_connection()` for database access.
- `conn.execute()` for parameterized SQL.
- `dict_row` results, so records are returned as dictionaries.
- `math.ceil()` for pagination calculations.

We'll reuse that approach.

## Step 3 — Create `company_directory.py`

Create the file:

```bash
touch app/services/company_directory.py
```

Paste this code:

<CodeBlock language="python" editable>
import math

from database.connection import get_connection

def get_company_directory(
    state: str | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> dict:
    """
    Retrieve company records for the directory.

    Supports optional state and status filters
    with pagination.
    """

    if page < 1:
        raise ValueError("Page must be at least 1.")

    if not 1 <= limit <= 50:
        raise ValueError("Limit must be between 1 and 50.")

    offset = (page - 1) * limit

    # Build conditions using parameterized SQL.
    conditions = []
    params = []

    if state:
        conditions.append("lower(state) = lower(%s)")
        params.append(state)

    if status:
        conditions.append("lower(status) = lower(%s)")
        params.append(status)

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    with get_connection() as conn:

        with conn.transaction():

            # Count all matching companies.
            count_query = f"""
                SELECT COUNT(*) AS total
                FROM companies
                {where_clause};
            """

            total = conn.execute(
                count_query,
                tuple(params),
            ).fetchone()["total"]

            # Fetch only the requested page.
            directory_query = f"""
                SELECT
                    company_number,
                    name,
                    old_name,
                    state,
                    incorporated,
                    status,
                    paid_up_capital_inr
                FROM companies
                {where_clause}
                ORDER BY name ASC, company_number ASC
                LIMIT %s OFFSET %s;
            """

            rows = conn.execute(
                directory_query,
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

### Understand one important part

We dynamically construct the `WHERE` clause.

For example, if the user selects Karnataka and Active:

```sql
SELECT *
FROM companies
WHERE lower(state) = lower('Karnataka')
AND lower(status) = lower('Active')
ORDER BY name ASC
LIMIT 20 OFFSET 0;
```

If the user selects no filters, the query simply retrieves all companies.

**Why use parameterized SQL?**

We only construct the SQL condition structure ourselves. Actual filter values are passed separately through `%s` parameters. This protects against SQL injection.

## Step 4 — Add the API endpoint

Once you've created the service, add this import to `app/api/routes/companies.py`:

```python
from app.services.company_directory import get_company_directory
```

Then add this endpoint below your existing `/filters` endpoint:

```python
@router.get("/directory")
def company_directory(
    state: str | None = Query(default=None, max_length=100),
    status: str | None = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
):
    try:
        return get_company_directory(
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

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve company directory.",
        ) from exc
```

### Test the endpoint

Restart FastAPI and open:

`http://127.0.0.1:8000/docs`

Try:

```text
GET /api/companies/directory
```

Also test:

```text
GET /api/companies/directory?state=Karnataka&page=1&limit=20
```

Expected response structure:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "limit": 20,
  "total_pages": 0,
  "has_next": false,
  "has_previous": false
}
```

The empty array above is just an example response.

**One thing to note:** We haven't added caching to this endpoint yet. Let's first verify that the directory API works correctly.

Once it works, we'll connect it to React and build the actual Companies page.

## You

its working

## ChatGPT

Great! Your backend Company Directory API is now working. Let's connect it to React.

## Step 5 — Create the frontend API service

Open:

```bash
cd ~/GEN_AI_PROJECTS/FileSure/frontend
```

Create:

`src/services/directoryApi.ts`

Paste:

<CodeBlock language="typescript" editable>
import type { CompanySearchResponse } from "../types/company";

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
</CodeBlock>

### Why reuse `CompanySearchResponse`?

Your directory endpoint returns the same pagination structure as your search endpoint:

- `items`
- `total`
- `page`
- `limit`
- `total_pages`
- `has_next`
- `has_previous`

So we don't need to create another response type.

### Next

Create the API service and tell me when it's done. Then we'll build the Companies page with a professional data table, filters, sorting, and pagination.

## You

done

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

---

*Exported by GPT Exporter*

[danbenba.dev](https://danbenba.dev)