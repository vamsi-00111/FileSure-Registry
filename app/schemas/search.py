
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict


class CompanySearchItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    company_number: str
    name: str
    old_name: str | None
    state: str
    incorporated: date
    status: str
    paid_up_capital_inr: Decimal | None

    match_type: Literal[
        "Exact CIN",
        "Exact current name",
        "Exact previous name",
        "Similar match",
    ]


class CompanySearchResponse(BaseModel):
    items: list[CompanySearchItem]

    total: int
    page: int
    limit: int
    total_pages: int
    has_next: bool
    has_previous: bool
