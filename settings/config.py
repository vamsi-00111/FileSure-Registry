
from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central application configuration."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application settings
    app_name: str = "FileSure"
    app_env: Literal["development", "testing", "production"] = "development"
    debug: bool = False

    # Database settings
    neon_database_url: str

    db_pool_min_size: int = Field(default=2, ge=1)
    db_pool_max_size: int = Field(default=10, ge=1)

    @field_validator("db_pool_max_size")
    @classmethod
    def validate_pool_size(cls, value: int, info):
        min_size = info.data.get("db_pool_min_size", 1)

        if value < min_size:
            raise ValueError(
                "DB_POOL_MAX_SIZE must be >= DB_POOL_MIN_SIZE"
            )

        return value
    
    ttl: int = Field(default=3600, ge=1, description="Cache TTL in seconds")



@lru_cache
def get_settings() -> Settings:
    """
    Load settings once and cache them.
    Subsequent calls reuse the same Settings instance.
    """
    return Settings()


settings = get_settings()


