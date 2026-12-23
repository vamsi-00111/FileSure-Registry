
import type {
  CompanySearchParams,
  CompanySearchResponse,
  CompanyFilters,
} from "../types/company";





const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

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
