
import re
import math

from psycopg import connect
from psycopg.rows import dict_row

from database.connection import get_connection
from settings.config import settings


def normalize_query(query: str) -> str:
    """Remove spaces and punctuation for exact comparisons."""
    return re.sub(r"[^a-z0-9]", "", query.lower())


SEARCH_CTE = """
WITH input AS (
    SELECT
        %s::text AS search_query,
        %s::text AS normalized_query,
        %s::text AS state_filter,
        %s::text AS status_filter
),
matched AS (
    SELECT
        c.company_number,
        c.name,
        c.old_name,
        c.state,
        c.incorporated,
        c.status,
        c.paid_up_capital_inr,

        CASE
            WHEN regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 1

            WHEN regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 2

            WHEN regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 3

            ELSE 4
        END AS match_priority,

        GREATEST(
            similarity(c.company_number, i.normalized_query),
            word_similarity(i.search_query, c.name),
            word_similarity(
                i.search_query,
                coalesce(c.old_name, '')
            )
        ) AS relevance,

        CASE
            WHEN regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact CIN'

            WHEN regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact current name'

            WHEN regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query
                THEN 'Exact previous name'

            ELSE 'Similar match'
        END AS match_type

    FROM companies AS c
    CROSS JOIN input AS i

    WHERE
        (i.state_filter IS NULL
            OR lower(c.state) = lower(i.state_filter))

        AND (i.status_filter IS NULL
            OR lower(c.status) = lower(i.status_filter))

        AND (
            regexp_replace(
                lower(c.company_number),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR regexp_replace(
                lower(c.name),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR regexp_replace(
                lower(coalesce(c.old_name, '')),
                '[^a-z0-9]', '', 'g'
            ) = i.normalized_query

            OR (
                length(i.normalized_query) >= 3
                AND (
                c.company_number %% i.normalized_query
            OR  c.name %%> i.search_query
            OR  c.old_name %%> i.search_query
                )
            )
        )
)
"""


def search_companies(
    query: str,
    state: str | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
) -> dict:

    query = query.strip()

    if len(query) < 2:
        raise ValueError("Search query must contain at least 2 characters.")

    if page < 1:
        raise ValueError("Page must be at least 1.")

    if not 1 <= limit <= 50:
        raise ValueError("Limit must be between 1 and 50.")

    normalized_query = normalize_query(query)

    offset = (page - 1) * limit

    params = (
        query,
        normalized_query,
        state,
        status,
    )

    with get_connection() as conn:

        with conn.transaction():

            # Configure fuzzy matching thresholds for this transaction.
            conn.execute("""
                SELECT
                    set_config(
                        'pg_trgm.similarity_threshold',
                        '0.30',
                        true
                    ),
                    set_config(
                        'pg_trgm.word_similarity_threshold',
                        '0.35',
                        true
                    );
            """)

            # Get total matching records.
            count_query = SEARCH_CTE + """
                SELECT COUNT(*) AS total
                FROM matched;
            """

            total = conn.execute(
                count_query,
                params,
            ).fetchone()["total"]

            # Get only the requested page.
            results_query = SEARCH_CTE + """
                SELECT
                    company_number,
                    name,
                    old_name,
                    state,
                    incorporated,
                    status,
                    paid_up_capital_inr,
                    match_type,
                    relevance

                FROM matched

                ORDER BY
                    match_priority ASC,
                    relevance DESC,
                    name ASC,
                    company_number ASC

                LIMIT %s OFFSET %s;
            """

            rows = conn.execute(
                results_query,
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
