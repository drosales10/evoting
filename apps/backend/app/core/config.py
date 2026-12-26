from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

WORKSPACE_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    app_name: str = "eVoting API"
    environment: str = "development"
    database_url: str | None = None
    cors_origins: list[str] = ["http://localhost:3000"]
    jwt_secret: str | None = None
    access_token_minutes: int = 10
    refresh_token_days: int = 7
    secure_cookies: bool = False
    admin_mfa_required: bool = True
    mfa_encryption_key: str | None = None
    voter_test_mode: bool = False
    voter_test_code: str | None = None
    # Cryptographic / production gates
    zkp_verification_enabled: bool = False
    require_dual_tally_approval: bool = False
    ballot_issuance_required: bool = True
    force_https_redirect: bool = False
    rate_limit_otp_per_minute: int = 5
    rate_limit_login_per_minute: int = 10
    rate_limit_ballot_per_minute: int = 20
    rate_limit_public_receipt_per_minute: int = 60
    mailtrap_api_token: str | None = None
    mailtrap_api_mode: str = "sending"
    app_public_url: str = "http://localhost:3000"
    smtp_from: str = ""
    password_reset_ttl_hours: int = 2
    seed_admin_email: str | None = None
    seed_admin_password: str | None = None
    seed_admin_name: str | None = None
    seed_admin_org_slug: str | None = None
    seed_admin_org_name: str | None = None
    seed_admin_role: str = "ELECTORAL_JUSTICE"
    # IANA timezone for display/business-day semantics (storage remains UTC).
    app_timezone: str = "America/Caracas"
    # Google Gemini (optional public FAQ assistant; outside ballot path)
    gemini_enabled: bool = False
    gemini_api_key: str | None = None
    gemini_model_id: str = "gemini-3.5-flash"
    gemini_max_tokens: int = 1536
    rate_limit_assistant_per_minute: int = 20

    model_config = SettingsConfigDict(
        # Root .env last so workspace secrets override apps/backend/.env placeholders.
        env_file=(WORKSPACE_ROOT / "apps/backend/.env", WORKSPACE_ROOT / ".env"),
        env_file_encoding="utf-8-sig",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def is_production(self) -> bool:
        return self.environment.lower() in {"production", "prod", "staging"}

    @property
    def pilot_overrides_allowed(self) -> bool:
        return self.environment == "development" and self.voter_test_mode

    @model_validator(mode="after")
    def reject_voter_test_mode_in_production(self) -> "Settings":
        if self.is_production and self.voter_test_mode:
            msg = (
                "VOTER_TEST_MODE cannot be enabled when ENVIRONMENT is production, prod or staging"
            )
            raise ValueError(msg)
        if self.is_production and self.voter_test_code:
            msg = "VOTER_TEST_CODE must be empty when ENVIRONMENT is production, prod or staging"
            raise ValueError(msg)
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
