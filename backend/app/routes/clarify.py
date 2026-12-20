from fastapi import APIRouter, Depends
from app.core.security import enforce_rate_limit
from app.schemas.models import ClarifyEvaluateRequest, ClarifyEvaluateResponse
from app.services.clarification import evaluate_clarification_reply

router = APIRouter(tags=["clarifications"])


@router.post(
    "/clarify/evaluate",
    response_model=ClarifyEvaluateResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def clarify_evaluate(payload: ClarifyEvaluateRequest) -> ClarifyEvaluateResponse:
    """
    Evaluates a client reply against an unresolved clarification question.
    Never automatically approves scope; humanApprovalRequired is always true.
    """
    return await evaluate_clarification_reply(payload)