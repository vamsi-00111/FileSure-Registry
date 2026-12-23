
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CompanyRecord(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="ignore",
    )

    company_number: str = Field(min_length=1, max_length=25)
    name: str = Field(min_length=1)
    old_name: str | None = None
    state: str = Field(min_length=1, max_length=100)
    incorporated: date
    status: str = Field(min_length=1, max_length=50)

    paid_up_capital_inr: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=18,
        decimal_places=2,
    )

    @field_validator("company_number")
    @classmethod
    def normalize_cin(cls, value: str) -> str:
        return value.upper()

    @field_validator("old_name", mode="before")
    @classmethod
    def empty_old_name_to_none(cls, value):
        if value is None or (
            isinstance(value, str) and not value.strip()
        ):
            return None
        return value

    @field_validator("paid_up_capital_inr", mode="before")
    @classmethod
    def empty_capital_to_none(cls, value):
        if value is None or (
            isinstance(value, str) and not value.strip()
        ):
            return None
        return value
