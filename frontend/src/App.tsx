
import { useEffect, useState } from "react";
import {
  Search,
  Loader2,
  Building2,
  RotateCcw,
} from "lucide-react";

import {
  getCompanyFilters,
  searchCompanies,
} from "./services/companyApi";

import type {
  Company,
  CompanyFilters,
  CompanySearchResponse,
} from "./types/company";

import "./App.css";

function formatCapital(value: string | null): string {
  if (value === null) return "Not available";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return "Not available";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function App() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [filters, setFilters] = useState<CompanyFilters>({
    states: [],
    statuses: [],
  });

  const [filtersLoading, setFiltersLoading] = useState(true);
  const [filtersError, setFiltersError] = useState<string | null>(null);

  const [results, setResults] =
    useState<CompanySearchResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);

  // Load available filters from FastAPI.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchFilters() {
      setFiltersLoading(true);
      setFiltersError(null);

      try {
        const data = await getCompanyFilters();

        if (!controller.signal.aborted) {
          setFilters(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setFiltersError(
          err instanceof Error
            ? err.message
            : "Unable to load filters.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setFiltersLoading(false);
        }
      }
    }

    fetchFilters();

    return () => controller.abort();
  }, []);

  // Debounce search input.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch companies whenever search, filters, or page changes.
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
            state: selectedState || undefined,
            status: selectedStatus || undefined,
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
  }, [
    debouncedQuery,
    selectedState,
    selectedStatus,
    page,
  ]);

  function handleStateChange(value: string) {
    setSelectedState(value);
    setPage(1);
  }

  function handleStatusChange(value: string) {
    setSelectedStatus(value);
    setPage(1);
  }

  function clearFilters() {
    setSelectedState("");
    setSelectedStatus("");
    setPage(1);
  }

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

          <span
            className={`status ${company.status
              .toLowerCase()
              .replaceAll(" ", "-")}`}
          >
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
            Capital: {formatCapital(company.paid_up_capital_inr)}
          </span>
        </div>

        <span className="match-type">
          {company.match_type}
        </span>
      </article>
    );
  }

  const hasActiveFilters = Boolean(
    selectedState || selectedStatus,
  );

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

        {/* Company filters */}
        <div className="filters-container">
          <div className="filter-group">
            <label htmlFor="state-filter">
              State
            </label>

            <select
              id="state-filter"
              value={selectedState}
              onChange={(event) =>
                handleStateChange(event.target.value)
              }
              disabled={filtersLoading || filtersError !== null}
            >
              <option value="">All states</option>

              {filters.states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="status-filter">
              Company status
            </label>

            <select
              id="status-filter"
              value={selectedStatus}
              onChange={(event) =>
                handleStatusChange(event.target.value)
              }
              disabled={filtersLoading || filtersError !== null}
            >
              <option value="">All statuses</option>

              {filters.statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="clear-filters"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        </div>

        {filtersLoading && (
          <p className="filter-message">
            Loading filter options...
          </p>
        )}

        {filtersError && (
          <p className="error-state">
            {filtersError}
          </p>
        )}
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
          <div className="error-state">{error}</div>
        )}

        {!loading && !error && results && (
          <>
            <div className="results-heading">
              <h2>Search results</h2>

              <span>
                {results.total} companies found
              </span>
            </div>

            {results.items.length > 0 ? (
              results.items.map(renderCompany)
            ) : (
              <div className="empty-state">
                No companies found. Try another name or change
                your filters.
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
