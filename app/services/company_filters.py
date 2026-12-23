
from psycopg.rows import dict_row

from database.connection import get_connection


def get_company_filters() -> dict:
    """
    Retrieve distinct states and statuses from PostgreSQL.
    """

    with get_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cursor:

            cursor.execute("""
                SELECT DISTINCT state
                FROM companies
                WHERE state IS NOT NULL
                  AND TRIM(state) <> ''
                ORDER BY state;
            """)
            states = [row["state"] for row in cursor.fetchall()]

            cursor.execute("""
                SELECT DISTINCT status
                FROM companies
                WHERE status IS NOT NULL
                  AND TRIM(status) <> ''
                ORDER BY status;
            """)
            statuses = [row["status"] for row in cursor.fetchall()]

    return {
        "states": states,
        "statuses": statuses,
    }






