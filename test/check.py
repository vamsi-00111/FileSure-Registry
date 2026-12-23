from psycopg import connect
from settings.config import settings


def check_indexes():
    query = """
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'companies'
        ORDER BY indexname;
    """

    with connect(settings.neon_database_url) as conn:
        with conn.cursor() as cursor:
            cursor.execute(query)

            indexes = cursor.fetchall()

            for name, definition in indexes:
                print(f"\n{name}")
                print(definition)

    if not indexes:
        print("No indexes found.")


if __name__ == "__main__":
    check_indexes()