


from fastapi import APIRouter, HTTPException, Query

from app.schemas.search import CompanySearchResponse
from app.services.company_search import search_companies
from app.services.company_filters import get_company_filters
from app.services.search_cache import (
    make_search_cache_key,
    get_cached_search,
    set_cached_search,
)

from app.services.company_directory import get_company_directory

router = APIRouter(
    prefix="/api/companies",
    tags=["Companies"],
)


@router.get(
    "/search",
    response_model=CompanySearchResponse,
)
def search_company_records(
    q: str = Query(
        min_length=2,
        max_length=100,
        description="Company name, previous name, or CIN",
    ),
    state: str | None = Query(default=None, max_length=100),
    status: str | None = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
):
    try:
        cache_key = make_search_cache_key(
        query=q,
        state=state,
        status=status,
        page=page,
        limit=limit,
)

        # 1. Check cache first.
        cached_result = get_cached_search(cache_key)

        if cached_result is not None:
            return cached_result
        
        result= search_companies(
            query=q,
            state=state,
            status=status,
            page=page,
            limit=limit,
        )
        set_cached_search(cache_key, result)

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

@router.get("/filters")
def get_company_filter_options():
    try:
        return get_company_filters()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve company filters.",
        ) from exc

@router.get("/directory")
def company_directory(
    state: str | None = Query(default=None, max_length=100),
    status: str | None = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=50),
):
    try:
        return get_company_directory(
            state=state,
            status=status,
            page=page,
            limit=limit,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve company directory.",
        ) from exc