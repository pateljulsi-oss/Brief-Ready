import re
import zlib
from fastapi.testclient import TestClient
from app.core.security import rate_limiter
from app.core.settings import get_settings
from app.main import create_app


def _client() -> TestClient:
    rate_limiter.reset()
    get_settings.cache_clear()
    return TestClient(create_app())


def _extract_pdf_text(pdf_bytes: bytes) -> str:
    """
    Decompresses PDF FlateDecode streams using built-in zlib and extracts
    literal text strings rendered by fpdf2 so tests verify real content.
    """
    chunks: list[str] = []
    for match in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", pdf_bytes, re.DOTALL):
        raw_stream = match.group(1)
        try:
            decoded = zlib.decompress(raw_stream).decode("latin-1", errors="ignore")
        except zlib.error:
            decoded = raw_stream.decode("latin-1", errors="ignore")

        for lit in re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)", decoded):
            cleaned = (
                lit.replace(r"\(", "(")
                .replace(r"\)", ")")
                .replace(r"\\", "\\")
            )
            chunks.append(cleaned)

    return " ".join(chunks)


def test_export_brief_pdf_renders_verified_content_and_unicode_safely() -> None:
    client = _client()
    resp = client.post(
        "/export/pdf",
        json={
            "title": "Alder Street Bakery — Brief €4.200",
            "fields": {
                "overview": "Website refresh with “Home” and ‘Menu’ pages.",
                "deliverables": "Five core pages.",
                "features": "Per-location hours & map links.",
                "constraints": "To be confirmed",
                "timeline": "To be confirmed",
                "responsibilities": "To be confirmed",
                "definitionOfDone": "To be confirmed",
            },
            "checklist": [
                {
                    "id": "chk-1",
                    "label": "Five core pages",
                    "checked": True,
                    "origin": "confirmed_scope",
                },
                {
                    "id": "chk-2",
                    "label": "Verify favicon 🚀",
                    "checked": False,
                    "origin": "user_created",
                },
            ],
        },
    )
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert "attachment; filename=" in resp.headers["content-disposition"]
    assert resp.content.startswith(b"%PDF-")

    extracted = _extract_pdf_text(resp.content)
    assert "Alder Street Bakery" in extracted
    assert "EUR 4.200" in extracted
    assert "To be confirmed" in extracted
    assert "Confirmed Deliverables Checklist" in extracted
    assert "[x] Five core pages" in extracted
    assert "[ ] Verify favicon" in extracted
    assert "(added by user)" in extracted


def test_export_change_request_pdf_distinguishes_internal_vs_client_stage() -> None:
    client = _client()

    # 1. Internal decision recorded must NOT claim client confirmation
    resp_internal = client.post(
        "/export/change-request/pdf",
        json={
            "id": "cr-demo-01",
            "title": "Add allergen filter tags",
            "description": "Client asked for vegan & gluten-free filter toggles.",
            "relatedScopeItem": "Deliverable: Seasonal menu",
            "impactSummary": "Adds CMS fields and client-side filter controls.",
            "status": "approved",
            "approvalStage": "internal_recorded",
            "createdAt": "2026-12-20T10:00:00Z",
            "updatedAt": "2026-12-20T10:00:00Z",
            "history": [
                {
                    "id": "ev-1",
                    "timestamp": "2026-12-20T10:00:00Z",
                    "action": "Internal approval recorded (awaiting client confirmation)",
                }
            ],
        },
    )
    assert resp_internal.status_code == 200
    assert resp_internal.headers["content-type"] == "application/pdf"
    internal_text = _extract_pdf_text(resp_internal.content)
    assert "Add allergen filter tags" in internal_text
    assert "Internal team decision recorded (awaiting actual client confirmation)" in internal_text
    assert "does not by itself constitute client approval" in internal_text

    # 2. Client confirmation received
    resp_client = client.post(
        "/export/change-request/pdf",
        json={
            "id": "cr-demo-01",
            "title": "Add allergen filter tags",
            "description": "Client asked for vegan & gluten-free filter toggles.",
            "relatedScopeItem": "Deliverable: Seasonal menu",
            "impactSummary": "Adds CMS fields and client-side filter controls.",
            "status": "approved",
            "approvalStage": "client_confirmed",
            "createdAt": "2026-12-20T10:00:00Z",
            "updatedAt": "2026-12-20T11:00:00Z",
            "history": [],
        },
    )
    assert resp_client.status_code == 200
    client_text = _extract_pdf_text(resp_client.content)
    assert "Client confirmation received" in client_text


def test_export_pdf_rejects_empty_title() -> None:
    client = _client()
    resp = client.post(
        "/export/pdf",
        json={
            "title": "",
            "fields": {},
            "checklist": [],
        },
    )
    assert resp.status_code == 422
    assert resp.json()["code"] == "VALIDATION_ERROR"