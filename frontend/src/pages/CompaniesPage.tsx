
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
