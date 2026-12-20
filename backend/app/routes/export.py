from fastapi import APIRouter, Depends
from fastapi.responses import Response
from app.core.security import enforce_rate_limit
from app.schemas.models import (
    BriefPdfExportRequest,
    ChangeRequestPdfExportRequest,
)
from app.services.pdf_generator import (
    render_brief_pdf,
    render_change_request_pdf,
    sanitise_filename,
)

router = APIRouter(tags=["export"])


@router.post(
    "/export/pdf",
    dependencies=[Depends(enforce_rate_limit)],
)
def export_brief_pdf(payload: BriefPdfExportRequest) -> Response:
    """Generates a downloadable PDF from the reviewed project brief."""
    pdf_bytes = render_brief_pdf(payload)
    filename = sanitise_filename(payload.title, "brief")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post(
    "/export/change-request/pdf",
    dependencies=[Depends(enforce_rate_limit)],
)
def export_change_request_pdf(payload: ChangeRequestPdfExportRequest) -> Response:
    """
    Generates a downloadable change-request PDF.
    Document generation alone does not mark the change request as approved.
    """
    pdf_bytes = render_change_request_pdf(payload)
    filename = sanitise_filename(payload.title, "change-request")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )