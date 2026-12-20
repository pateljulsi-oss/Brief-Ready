from fastapi import APIRouter, Depends
from app.core.security import enforce_rate_limit
from app.schemas.models import ScopeCompareRequest, ScopeCompareResponse
from app.services.scope_comparison import compare_scope_versions

router = APIRouter(tags=["scope"])


@router.post(
    "/scope/compare",
    response_model=ScopeCompareResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def scope_compare(payload: ScopeCompareRequest) -> ScopeCompareResponse:
    """
    Compares a proposed revision against the baseline brief.
    All returned items remain strictly in `proposed` reviewState until a human approves.
    """
    return await compare_scope_versions(payload)