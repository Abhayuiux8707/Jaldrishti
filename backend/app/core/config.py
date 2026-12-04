from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    database_url: str = "sqlite:///./jaldrishti-dev.db"
    api_cors_origins: str = "http://localhost:5173"
    authority_api_token: str = ""
    open_meteo_base_url: str = "https://api.open-meteo.com/v1/forecast"
    ingest_interval_minutes: int = Field(default=0, ge=0, le=1440)
    ingest_locations: str = "[]"
    max_request_bytes: int = 1_048_576
    rate_limit_per_minute: int = 120

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False)

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.api_cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
