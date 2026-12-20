from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / backend/.env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "BriefReady API"
    app_version: str = "0.1.0"
    environment: str = "development"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: float = 25.0

    allowed_origins: str = (
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173"
    )

    min_request_chars: int = 30
    max_request_chars: int = 20_000
    max_payload_bytes: int = 100_000
    rate_limit_per_minute: int = 30

    @property
    def allowed_origins_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.strip())


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
