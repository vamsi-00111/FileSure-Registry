
from copy import deepcopy
from threading import RLock

from cachetools import TTLCache
from settings.config import settings


# Maximum 512 cached searches.
# Each entry expires after 60 seconds.
_search_cache = TTLCache(
    maxsize=512,
    ttl=settings.ttl,
)

_cache_lock = RLock()


def make_search_cache_key(
    query: str,
    state: str | None,
    status: str | None,
    page: int,
    limit: int,
) -> tuple:
    """
    Generate a unique key for each search configuration.
    """

    return (
        query.strip().casefold(),
        state.strip().casefold() if state else None,
        status.strip().casefold() if status else None,
        page,
        limit,
    )


def get_cached_search(key: tuple):
    """
    Return cached results if available.
    """

    with _cache_lock:
        result = _search_cache.get(key)

        if result is None:
            return None

        return deepcopy(result)


def set_cached_search(key: tuple, result: dict) -> None:
    """
    Store search results in cache.
    """

    with _cache_lock:
        _search_cache[key] = deepcopy(result)


def clear_search_cache() -> None:
    """
    Clear all cached searches.
    """

    with _cache_lock:
        _search_cache.clear()
