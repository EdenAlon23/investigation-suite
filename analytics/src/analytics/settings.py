"""Configuration from environment variables only (12-factor). Nothing secret has a default."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ANALYTICS_", extra="ignore")

    environment: str = "development"
    # Shared secret the .NET API presents when calling analytics (service-to-service).
    # Replaced by managed identity / mTLS on Azure.
    # No default: the service refuses to start without it.
    service_token: str = Field(min_length=32)
    allowed_origins: list[str] = []


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # values come from the environment
