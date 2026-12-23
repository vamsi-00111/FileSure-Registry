
import type { SearchHistoryItem } from "../types/searchHistory";

const STORAGE_KEY = "filesure_search_history";
const MAX_HISTORY = 20;

export function getSearchHistory(): SearchHistoryItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is SearchHistoryItem =>
        item !== null &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.query === "string" &&
        typeof item.state === "string" &&
        typeof item.status === "string" &&
        typeof item.searchedAt === "string",
    );
  } catch {
    return [];
  }
}

export function saveSearchHistory(
  query: string,
  state = "",
  status = "",
): SearchHistoryItem[] {
  const history = getSearchHistory();

  const newEntry: SearchHistoryItem = {
    id: crypto.randomUUID(),
    query: query.trim(),
    state,
    status,
    searchedAt: new Date().toISOString(),
  };

  // Avoid consecutive duplicate searches with identical filters.
  const filtered = history.filter(
    (item) =>
      !(
        item.query.toLowerCase() === query.trim().toLowerCase() &&
        item.state === state &&
        item.status === status
      ),
  );

  const updated = [newEntry, ...filtered].slice(0, MAX_HISTORY);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  return updated;
}

export function deleteSearchHistoryItem(
  id: string,
): SearchHistoryItem[] {
  const updated = getSearchHistory().filter(
    (item) => item.id !== id,
  );

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  return updated;
}

export function clearSearchHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}
