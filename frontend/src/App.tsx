
import { useState } from "react";

import SearchPage from "./pages/SearchPage";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import SearchHistory from "./components/search/SearchHistory";

import {
  getSearchHistory,
  deleteSearchHistoryItem,
  clearSearchHistory,
} from "./services/searchHistory";

import type { SearchHistoryItem } from "./types/searchHistory";

import CompaniesPage from "./pages/CompaniesPage";


import "./App.css";






function App() {
  const [activePage, setActivePage] = useState("search");

  const pageTitles: Record<string, string> = {
    search: "Company Search",
    history: "Search History",
    companies: "Companies",
    settings: "Settings",
  };

  const [history, setHistory] = useState<SearchHistoryItem[]>(
  () => getSearchHistory(),
);

const [historySelection, setHistorySelection] =
  useState<SearchHistoryItem | null>(null);

function handleSearchAgain(item: SearchHistoryItem) {
  setHistorySelection(item);
  setActivePage("search");
}

function handleDeleteHistory(id: string) {
  setHistory((current) => {
    const updated = current.filter((item) => item.id !== id);
    deleteSearchHistoryItem(id);
    return updated;
  });
}

function handleClearHistory() {
  clearSearchHistory();
  setHistory([]);
}

  return (
    <div className="dashboard">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="dashboard-main">
        <Header currentPage={activePage} />

        <div className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="page-eyebrow">REGISTRY WORKSPACE</p>
              <h1>{pageTitles[activePage] ?? "Dashboard"}</h1>
              <p>
                Search and explore company registration information.
              </p>
            </div>
          </div>

          {activePage === "search" ? (
  <SearchPage
    initialSearch={historySelection}
    onSearchCompleted={setHistory}
  />
    ) : activePage === "history" ? (
          <SearchHistory
            history={history}
            onSearchAgain={handleSearchAgain}
            onDelete={handleDeleteHistory}
            onClear={handleClearHistory}
          />
        ) : activePage === "companies" ? (
          <CompaniesPage />
        ) : (
          <section className="dashboard-placeholder">
            <div className="placeholder-icon">
              <span>▦</span>
            </div>
            <h2>{pageTitles[activePage]} coming soon</h2>
            <p>This workspace section is under development.</p>
          </section>
      )}
        </div>
      </main>
    </div>
  );
}

export default App;
