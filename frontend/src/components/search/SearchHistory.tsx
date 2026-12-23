
import {
  Clock,
  Search,
  Trash2,
  RotateCcw,
  MapPin,
  Filter,
} from "lucide-react";

import type { SearchHistoryItem } from "../../types/searchHistory";

interface SearchHistoryProps {
  history: SearchHistoryItem[];
  onSearchAgain: (item: SearchHistoryItem) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

function SearchHistory({
  history,
  onSearchAgain,
  onDelete,
  onClear,
}: SearchHistoryProps) {
  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown date";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <section className="history-page">
      <div className="history-toolbar">
        <div>
          <h2>Recent searches</h2>
          <p>
            Your previous company registry searches.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            className="history-clear-button"
            onClick={onClear}
          >
            <Trash2 size={15} />
            Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <Clock size={27} />
          </div>

          <h3>No search history yet</h3>

          <p>
            Your successful company searches will appear here.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((item) => (
            <article className="history-card" key={item.id}>
              <div className="history-card-icon">
                <Search size={19} />
              </div>

              <div className="history-card-content">
                <h3>{item.query}</h3>

                <div className="history-meta">
                  <span>
                    <Clock size={13} />
                    {formatDate(item.searchedAt)}
                  </span>

                  {item.state && (
                    <span>
                      <MapPin size={13} />
                      {item.state}
                    </span>
                  )}

                  {item.status && (
                    <span>
                      <Filter size={13} />
                      {item.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="history-card-actions">
                <button
                  type="button"
                  className="history-retry-button"
                  onClick={() => onSearchAgain(item)}
                  title="Run this search again"
                >
                  <RotateCcw size={15} />
                  Search again
                </button>

                <button
                  type="button"
                  className="history-delete-button"
                  onClick={() => onDelete(item.id)}
                  title="Delete search"
                  aria-label={`Delete ${item.query} from history`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default SearchHistory;
