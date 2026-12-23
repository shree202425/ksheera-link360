import os
from decimal import Decimal
from functools import lru_cache
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/ksheeralink"
    database_url_unpooled: str | None = None
    jwt_secret_key: str = "change-me-in-development"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    cors_origins: str = "http://localhost:3000"
    environment: str = Field(default_factory=lambda: "production" if os.getenv("VERCEL_ENV", "").lower() == "production" else "development")
    otp_expiry_minutes: int = 10
    max_login_attempts: int = 5
    app_version: str = "0.1.0"
    demo_milk_base_rate: Decimal = Decimal("32.00")
    demo_milk_fat_factor: Decimal = Decimal("0.40")
    demo_milk_snf_factor: Decimal = Decimal("0.10")
    demo_store_tax_rate: Decimal = Decimal("0.05")
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @model_validator(mode="after")
    def validate_security_settings(self):
        deployed = bool(os.getenv("VERCEL_ENV")) or os.getenv("VERCEL") == "1"
        secret_is_unsafe = len(self.jwt_secret_key) < 32 or self.jwt_secret_key == "change-me-in-development"
        if deployed and secret_is_unsafe:
            raise ValueError("JWT_SECRET_KEY must be a strong, unique value for every Vercel environment")
        if self.environment.lower() in {"production", "staging"}:
            if secret_is_unsafe:
                raise ValueError("JWT_SECRET_KEY must be a strong, unique value in production")
            if self.cors_origins.strip() == "*":
                raise ValueError("CORS_ORIGINS must not be wildcard in production")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
