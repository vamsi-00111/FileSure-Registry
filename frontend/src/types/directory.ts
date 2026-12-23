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