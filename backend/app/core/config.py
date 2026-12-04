from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_env: str = "development"
    database_url: str = "sqlite:///./jaldrishti-dev.db"
    api_cors_origins: str = "http://localhost:5173"
    authority_api_token: str = ""
    secret_key: str = ""
    token_ttl_minutes: int = Field(default=720, ge=5, le=10080)
    open_meteo_base_url: str = "https://api.open-meteo.com/v1/forecast"
    ingest_interval_minutes: int = Field(default=0, ge=0, le=1440)
    ingest_locations: str = "[]"
    max_request_bytes: int = 1_048_576
    rate_limit_per_minute: int = 120
    openweather_api_key: str = ""
    trust_proxy_headers: bool = False  # behind a trusted proxy (e.g. Vercel), rate-limit by the client IP it forwards
    help_cache_dir: str = ""
    demo_open_access: bool = False  # demo deployments only: anyone can enter the console as "Demo visitor"; ignored in production  # writable folder for cached help points; defaults to backend/cache

    @field_validator("database_url")
    @classmethod
    def _anchor_sqlite(cls, value: str) -> str:
        # A relative SQLite path is resolved against backend/, so the CLI and the server share one file wherever they start.
        prefix = "sqlite:///"
        if value.startswith(prefix) and not value.startswith(prefix + "/") and ":" not in value[len(prefix):]:
            return prefix + (BACKEND_DIR / value[len(prefix):]).resolve().as_posix()
        return value

    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore", case_sensitive=False)

    @property
    def open_access(self) -> bool:
        return self.demo_open_access and self.app_env != "production"

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.api_cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
