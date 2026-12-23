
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
