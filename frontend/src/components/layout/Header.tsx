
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
