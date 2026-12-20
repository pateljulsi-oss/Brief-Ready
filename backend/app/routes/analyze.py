from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from app.core.security import enforce_rate_limit
from app.core.settings import get_settings
from app.schemas.models import AnalyzeRequest, AnalyzeResponse
from app.services.orchestrator import (
    run_analysis_pipeline,
    stream_analysis_pipeline,
    validate_analyze_input,
)

router = APIRouter(tags=["analysis"])


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def analyze_request(payload: AnalyzeRequest) -> AnalyzeResponse:
    """
    Runs input validation, Gemini structured extraction (or rules-only fallback),
    Python quotation verification, deterministic rules, and confirmed-only brief generation.
    """
    return await run_analysis_pipeline(payload)


@router.post(
    "/analyze/stream",
    dependencies=[Depends(enforce_rate_limit)],
)
async def analyze_request_stream(payload: AnalyzeRequest) -> StreamingResponse:
    """
    Streams NDJSON progress events followed by a final `complete` event containing
    the exact same AnalyzeResponse schema as POST /analyze.
    """
    settings = get_settings()
    validate_analyze_input(payload.requestText, settings)
    return StreamingResponse(
        stream_analysis_pipeline(payload, settings=settings),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache"},
    )