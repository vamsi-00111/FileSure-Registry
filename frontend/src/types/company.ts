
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
