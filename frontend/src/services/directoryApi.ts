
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
    `${import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"}/api/companies/directory?${searchParams.toString()}`,
    { signal },
  );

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

    return response.json();
    }
