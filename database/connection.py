
import psycopg
from psycopg.rows import dict_row

from settings.config import settings


def get_connection():
    """
    Create and return a PostgreSQL database connection.
    """

    return psycopg.connect(
        settings.neon_database_url,
        row_factory=dict_row,
        connect_timeout=10,
    )
