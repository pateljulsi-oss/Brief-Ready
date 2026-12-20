from fastapi import APIRouter
from pydantic import BaseModel
from app.core.settings import get_settings

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    geminiConfigured: bool
    mode: str


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """
    Safe readiness endpoint.
    Never exposes API keys, secrets, or environment variables.
    """
    settings = get_settings()
    configured = settings.is_gemini_configured
    return HealthResponse(
        status="ok",
        service="briefready-backend",
        version=settings.app_version,
        geminiConfigured=configured,
        mode="ai_and_rules_ready" if configured else "rules_only_ready",
    )