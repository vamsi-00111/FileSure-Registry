
from psycopg import connect
from psycopg.conninfo import make_conninfo

from settings.config import settings


SCHEMA = """
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS companies (
    company_number VARCHAR(25) PRIMARY KEY,
    name TEXT NOT NULL,
    old_name TEXT,
    state VARCHAR(100) NOT NULL,
    incorporated DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    paid_up_capital_inr BIGINT
);

CREATE INDEX IF NOT EXISTS idx_companies_state
ON companies(state);

CREATE INDEX IF NOT EXISTS idx_companies_status
ON companies(status);

CREATE INDEX IF NOT EXISTS idx_companies_incorporated
ON companies(incorporated);

CREATE INDEX IF NOT EXISTS idx_companies_name_trgm
ON companies USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_companies_old_name_trgm
ON companies USING GIN (old_name gin_trgm_ops);
"""


def create_schema() -> None:
    database_url = settings.neon_database_url

    try:
        with connect(
            database_url,
            connect_timeout=10,
            autocommit=False,
        ) as connection:
            with connection.cursor() as cursor:
                cursor.execute(SCHEMA)

        print("Database schema created successfully!")

    except Exception as exc:
        print(f"Database setup failed: {type(exc).__name__}: {exc}")
        raise


if __name__ == "__main__":
    create_schema()
