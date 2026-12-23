
import math

from database.connection import get_connection


def get_company_directory(
    state: str | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> dict:
    """
    Retrieve company records for the directory.

    Supports optional state and status filters
    with pagination.
    """

    if page < 1:
        raise ValueError("Page must be at least 1.")

    if not 1 <= limit <= 50:
        raise ValueError("Limit must be between 1 and 50.")

    offset = (page - 1) * limit

    # Build conditions using parameterized SQL.
    conditions = []
    params = []

    if state:
        conditions.append("lower(state) = lower(%s)")
        params.append(state)

    if status:
        conditions.append("lower(status) = lower(%s)")
        params.append(status)

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    with get_connection() as conn:

        with conn.transaction():

            # Count all matching companies.
            count_query = f"""
                SELECT COUNT(*) AS total
                FROM companies
                {where_clause};
            """

            total = conn.execute(
                count_query,
                tuple(params),
            ).fetchone()["total"]

            # Fetch only the requested page.
            directory_query = f"""
                SELECT
                    company_number,
                    name,
                    old_name,
                    state,
                    incorporated,
                    status,
                    paid_up_capital_inr
                FROM companies
                {where_clause}
                ORDER BY name ASC, company_number ASC
                LIMIT %s OFFSET %s;
            """

            rows = conn.execute(
                directory_query,
                (*params, limit, offset),
            ).fetchall()

    total_pages = math.ceil(total / limit) if total else 0

    return {
        "items": rows,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_previous": page > 1,
    }
