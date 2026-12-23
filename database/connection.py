
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from settings.config import settings


connection_pool = ConnectionPool(
    conninfo=settings.neon_database_url,
    min_size=settings.db_pool_min_size,
    max_size=settings.db_pool_max_size,
    timeout=10,
    kwargs={
        "row_factory": dict_row,
        "connect_timeout": 10,
    },
    open=False,
)


def open_database_pool() -> None:
    """Open the database connection pool."""
    connection_pool.open()


def close_database_pool() -> None:
    """Close all connections when the application shuts down."""
    connection_pool.close()


def get_connection():
    """
    Borrow a connection from the shared pool.

    The connection is returned to the pool when the
    context manager exits.
    """
    return connection_pool.connection()
