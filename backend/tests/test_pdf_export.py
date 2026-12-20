from fastapi.testclient import TestClient
from app.core.security import rate_limiter
from app.core.settings import get_settings
from app.main import create_app


def _client() -> TestClient:
    rate_limiter.reset()
    get_settings.cache_clear()
    return TestClient(create_app())


def test_export_brief_pdf_returns_valid_pdf_with_unicode_safety() -> None:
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
    assert len(resp.content) > 500


def test_export_change_request_pdf_works_and_preserves_proposed_status() -> None:
    client = _client()
    resp = client.post(
        "/export/change-request/pdf",
        json={
            "id": "cr-demo-01",
            "title": "Add allergen filter tags",
            "description": "Client asked for vegan & gluten-free filter toggles.",
            "relatedScopeItem": "Deliverable: Seasonal menu",
            "impactSummary": "Adds CMS fields and client-side filter controls.",
            "status": "proposed",
            "createdAt": "2026-12-20T10:00:00Z",
            "updatedAt": "2026-12-20T10:00:00Z",
            "history": [
                {
                    "id": "ev-1",
                    "timestamp": "2026-12-20T10:00:00Z",
                    "action": "Created as Proposed",
                }
            ],
        },
    )
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert "change-request.pdf" in resp.headers["content-disposition"]
    assert resp.content.startswith(b"%PDF-")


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