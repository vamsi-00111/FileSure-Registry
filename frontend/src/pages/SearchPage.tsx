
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
          <button onClick={() => setQuery("Udayan Infra Limited")}>Udayan Infra Limited</button>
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

        {!loading &&
  !error &&
  debouncedQuery.length >= 2 &&
  results &&
  results.items.length === 0 && (
    <div className="search-message empty-message">
      <div className="empty-icon">
        <Building2 size={26} />
      </div>

      <h3>
        {hasActiveFilters
          ? "No companies match your filters"
          : "No matching companies found"}
      </h3>

      <p>
        {hasActiveFilters
          ? `We couldn't find companies matching "${debouncedQuery}" with the selected filters.`
          : `We couldn't find a company matching "${debouncedQuery}".`}
      </p>

      <div className="empty-suggestions">
        <strong>What you can try:</strong>

        <ul>
          <li>Try another company name or adjust your filters.</li>
          <li>Check the spelling of the company name.</li>
          <li>Try a shorter or more general company name.</li>
          <li>Search using the company's CIN.</li>
          {hasActiveFilters && (
            <li>Remove the selected state or status filters.</li>
          )}
        </ul>

        {hasActiveFilters && (
          <button
            type="button"
            className="clear-filters"
            onClick={clearFilters}
          >
            Clear filters and search again
          </button>
        )}
      </div>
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
