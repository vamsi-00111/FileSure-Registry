
import csv
from pathlib import Path

from pydantic import ValidationError
from database.connection import get_connection

from settings.company import CompanyRecord
from settings.config import settings


REQUIRED_COLUMNS = {
    "company_number",
    "name",
    "old_name",
    "state",
    "incorporated",
    "status",
    "paid_up_capital_inr",
}


INSERT_QUERY = """
    INSERT INTO companies (
        company_number,
        name,
        old_name,
        state,
        incorporated,
        status,
        paid_up_capital_inr
    )
    VALUES (%s, %s, %s, %s, %s, %s, %s)
    ON CONFLICT (company_number) DO NOTHING
    RETURNING company_number;
"""


def import_companies_csv(csv_path: Path) -> dict:

    report = {
        "total_rows": 0,
        "inserted": 0,
        "invalid": 0,
        "duplicates_in_file": 0,
        "already_exists": 0,
        "errors": [],
    }

    seen_cins = set()

    if not csv_path.is_file():
        raise FileNotFoundError(f"File not found: {csv_path}")

    with csv_path.open(
        "r",
        encoding="utf-8-sig",
        newline="",
    ) as file:

        reader = csv.DictReader(file)

        if not reader.fieldnames:
            raise ValueError("CSV file has no header.")

        # Normalize headers
        reader.fieldnames = [
            header.strip().lower() if header else ""
            for header in reader.fieldnames
        ]

        if len(reader.fieldnames) != len(set(reader.fieldnames)):
            raise ValueError("CSV contains duplicate column headers.")

        missing = REQUIRED_COLUMNS - set(reader.fieldnames)

        if missing:
            raise ValueError(
                f"Missing required columns: {sorted(missing)}"
            )

        with get_connection() as connection:

            with connection.cursor() as cursor:

                for row_number, row in enumerate(reader, start=2):

                    report["total_rows"] += 1

                    try:
                        # Validate row using reusable Pydantic model
                        company = CompanyRecord.model_validate(row)

                    except ValidationError as exc:
                        report["invalid"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "validation_error",
                            "details": exc.errors(
                                include_input=False
                            ),
                        })
                        continue

                    cin = company.company_number

                    # Duplicate within uploaded CSV
                    if cin in seen_cins:
                        report["duplicates_in_file"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "duplicate_in_file",
                            "company_number": cin,
                        })
                        continue

                    seen_cins.add(cin)

                    # Insert into Neon
                    cursor.execute(
                        INSERT_QUERY,
                        (
                            company.company_number,
                            company.name,
                            company.old_name,
                            company.state,
                            company.incorporated,
                            company.status,
                            company.paid_up_capital_inr,
                        ),
                    )

                    result = cursor.fetchone()

                    if result:
                        report["inserted"] += 1
                    else:
                        report["already_exists"] += 1

                        report["errors"].append({
                            "row": row_number,
                            "type": "already_exists",
                            "company_number": cin,
                        })

    return report


if __name__ == "__main__":

    result = import_companies_csv(
        Path("data/companies.csv")
    )

    print("\nIMPORT REPORT")
    print("-------------------------")

    for key, value in result.items():
        if key != "errors":
            print(f"{key}: {value}")

    print("\nERROR DETAILS:")

    for error in result["errors"]:
        print(error)
