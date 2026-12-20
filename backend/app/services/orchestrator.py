import re
from typing import AsyncIterator, Optional
from app.core.errors import AppError
from app.core.settings import Settings, get_settings
from app.schemas.models import (
    AnalyzeRequest,
    AnalyzeResponse,
    ProjectType,
)
from app.services.llm_client import (
    LLMFallbackError,
    LLMUnavailableError,
    extract_candidates_with_gemini,
)
from app.services.merger import (
    build_confirmed_only_brief,
    build_deliverables_checklist,
    build_prioritised_clarifications,
    build_rules_only_candidates,
    merge_and_verify_analysis,
)
from app.services.rules import (
    detect_missing_decisions,
    detect_vague_terms,
    infer_project_type,
)

ALPHANUMERIC_WORD_RE = re.compile(r"[a-zA-Z0-9]{2,}")


def validate_analyze_input(request_text: str, settings: Settings) -> None:
    """
    Matches frontend validation rules in `frontend/src/utils/validation.ts`
    while preserving unmodified `request_text` for verbatim offsets.
    """
    trimmed = request_text.strip()
    if not trimmed:
        raise AppError(
            status_code=422,
            code="EMPTY_REQUEST",
            message="Please paste or write a client project request before continuing.",
        )

    if len(request_text) > settings.max_request_chars:
        over_by = len(request_text) - settings.max_request_chars
        raise AppError(
            status_code=422,
            code="REQUEST_TOO_LONG",
            message=f"This request exceeds the {settings.max_request_chars:,}-character limit by {over_by:,} characters.",
        )

    if len(trimmed) < settings.min_request_chars:
        raise AppError(
            status_code=422,
            code="REQUEST_TOO_SHORT",
            message=f"Please include at least {settings.min_request_chars} characters so there is enough context to review.",
        )

    if not ALPHANUMERIC_WORD_RE.search(trimmed):
        raise AppError(
            status_code=422,
            code="INVALID_REQUEST_TEXT",
            message="Please enter readable project text rather than punctuation or symbols only.",
        )


def _assemble_response(
    source_text: str,
    effective_project_type: ProjectType,
    inferred_project_type: ProjectType,
    vague_terms,
    missing_decisions,
    candidates,
    *,
    is_rules_only: bool,
    fallback_reason: Optional[str],
) -> AnalyzeResponse:
    findings, trust_summary = merge_and_verify_analysis(
        source_text=source_text,
        project_type=effective_project_type,
        candidates=candidates,
        vague_terms=vague_terms,
        missing_decisions=missing_decisions,
        is_rules_only=is_rules_only,
    )

    brief_fields = build_confirmed_only_brief(findings)
    checklist = build_deliverables_checklist(findings)
    clarifications = build_prioritised_clarifications(findings, vague_terms)

    return AnalyzeResponse(
        analysisMode="rules_only_fallback" if is_rules_only else "ai_verified",
        fallbackReason=fallback_reason,
        projectType=effective_project_type,
        inferredProjectType=inferred_project_type,
        findings=findings,
        trustSummary=trust_summary,
        vagueTerms=vague_terms,
        missingDecisions=missing_decisions,
        briefFields=brief_fields,
        checklist=checklist,
        clarifications=clarifications,
    )


async def run_analysis_pipeline(
    payload: AnalyzeRequest,
    settings: Optional[Settings] = None,
) -> AnalyzeResponse:
    cfg = settings or get_settings()
    source_text = payload.requestText
    validate_analyze_input(source_text, cfg)

    inferred_type = infer_project_type(source_text)
    effective_type: ProjectType = payload.projectType or inferred_type

    vague_terms = detect_vague_terms(source_text)
    missing_decisions = detect_missing_decisions(source_text, effective_type)

    is_rules_only = False
    fallback_reason: Optional[str] = None

    try:
        candidates = await extract_candidates_with_gemini(
            source_text, effective_type, settings=cfg
        )
    except (LLMUnavailableError, LLMFallbackError) as exc:
        is_rules_only = True
        fallback_reason = str(exc)
        candidates = build_rules_only_candidates(
            source_text, vague_terms, missing_decisions
        )

    return _assemble_response(
        source_text=source_text,
        effective_project_type=effective_type,
        inferred_project_type=inferred_type,
        vague_terms=vague_terms,
        missing_decisions=missing_decisions,
        candidates=candidates,
        is_rules_only=is_rules_only,
        fallback_reason=fallback_reason,
    )


async def stream_analysis_pipeline(
    payload: AnalyzeRequest,
    settings: Optional[Settings] = None,
) -> AsyncIterator[str]:
    """
    Streams newline-delimited JSON (NDJSON) events:
      {"event": "progress", "stage": "...", "message": "..."}
      {"event": "complete", "result": <AnalyzeResponse>}
      {"event": "error", "code": "...", "message": "..."}
    """
    import json

    cfg = settings or get_settings()
    source_text = payload.requestText

    yield json.dumps({
        "event": "progress",
        "stage": "validating",
        "message": "Validating client request length and readability...",
    }) + "\n"

    inferred_type = infer_project_type(source_text)
    effective_type: ProjectType = payload.projectType or inferred_type

    yield json.dumps({
        "event": "progress",
        "stage": "rules",
        "message": f"Running deterministic {effective_type} decision and vague-term checks...",
    }) + "\n"

    vague_terms = detect_vague_terms(source_text)
    missing_decisions = detect_missing_decisions(source_text, effective_type)

    yield json.dumps({
        "event": "progress",
        "stage": "extracting",
        "message": "Extracting candidate requirements...",
    }) + "\n"

    is_rules_only = False
    fallback_reason: Optional[str] = None

    try:
        candidates = await extract_candidates_with_gemini(
            source_text, effective_type, settings=cfg
        )
    except (LLMUnavailableError, LLMFallbackError) as exc:
        is_rules_only = True
        fallback_reason = str(exc)
        candidates = build_rules_only_candidates(
            source_text, vague_terms, missing_decisions
        )

    yield json.dumps({
        "event": "progress",
        "stage": "verifying",
        "message": "Verifying quotations and calculating source offsets...",
    }) + "\n"

    try:
        result = _assemble_response(
            source_text=source_text,
            effective_project_type=effective_type,
            inferred_project_type=inferred_type,
            vague_terms=vague_terms,
            missing_decisions=missing_decisions,
            candidates=candidates,
            is_rules_only=is_rules_only,
            fallback_reason=fallback_reason,
        )
        yield json.dumps({
            "event": "complete",
            "result": result.model_dump(mode="json"),
        }) + "\n"
    except Exception:
        yield json.dumps({
            "event": "error",
            "code": "STREAM_PROCESSING_ERROR",
            "message": "An unexpected error occurred while assembling analysis results.",
        }) + "\n"