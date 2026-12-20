import json
from fastapi.testclient import TestClient
from app.core.security import rate_limiter
from app.core.settings import get_settings
from app.main import create_app
from app.services import llm_client


def _setup_client(monkeypatch, api_key: str = "fake-test-key") -> TestClient:
    rate_limiter.reset()
    monkeypatch.setenv("GEMINI_API_KEY", api_key)
    get_settings.cache_clear()
    return TestClient(create_app())


def test_clarify_evaluate_concrete_reply_with_mocked_gemini(monkeypatch) -> None:
    def fake_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "resolved",
            "explanation": "Client confirmed inquiry form without online payment.",
            "followUpQuestion": None,
            "evidenceQuote": "Let's use a simple inquiry form for version one, no online checkout.",
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", fake_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-1",
            "topic": "Cake Ordering Scope",
            "question": "Inquiry form or full online checkout?",
            "clientReply": "Let's use a simple inquiry form for version one, no online checkout.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    # Wait: "simple" is in vague lexicon, so deterministic safety downgrades! Let's check a concrete non-vague reply too:
    assert data["humanApprovalRequired"] is True
    assert data["suggestedStatus"] == "follow_up"  # downgraded because reply contained "simple"


def test_clarify_evaluate_truly_concrete_non_vague_reply_resolves(monkeypatch) -> None:
    reply = "Use an inquiry form with date and guest count, with no payment checkout in phase one."

    def fake_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "resolved",
            "explanation": "Client clearly selected an inquiry form without payments.",
            "followUpQuestion": None,
            "evidenceQuote": reply,
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", fake_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-1",
            "topic": "Cake Ordering Scope",
            "question": "Inquiry form or full online checkout?",
            "clientReply": reply,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["suggestedStatus"] == "resolved"
    assert data["humanApprovalRequired"] is True
    assert data["extractedEvidenceQuote"] == reply
    assert data["evidenceOffset"]["start"] == 0


def test_clarify_evaluate_hedged_reply_downgrades_ai_resolved(monkeypatch) -> None:
    def overly_optimistic_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "resolved",
            "explanation": "Client gave an answer.",
            "followUpQuestion": None,
            "evidenceQuote": "Maybe next month, budget is flexible.",
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", overly_optimistic_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-2",
            "topic": "Timeline & Budget",
            "question": "What is your exact launch date and budget?",
            "clientReply": "Maybe next month, budget is flexible.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["suggestedStatus"] == "follow_up"
    assert data["humanApprovalRequired"] is True


def test_clarify_evaluate_fallback_without_api_key(monkeypatch) -> None:
    client = _setup_client(monkeypatch, api_key="")
    resp = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-3",
            "topic": "Timeline",
            "question": "Launch date?",
            "clientReply": "Yes.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["evaluationMode"] == "rules_only_fallback"
    assert data["suggestedStatus"] == "unresolved"


def test_scope_compare_keeps_all_entries_proposed(monkeypatch) -> None:
    def fake_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "entries": [
                {
                    "kind": "added",
                    "area": "Stripe Checkout",
                    "beforeText": None,
                    "afterText": "Add Stripe payment and pickup slots for celebration cakes.",
                    "potentialImpact": "Adds payment setup and pickup scheduling logic.",
                    "evidenceQuote": "Add Stripe payment and pickup slots for celebration cakes.",
                },
                {
                    "kind": "modified",
                    "area": "Menu editing",
                    "beforeText": "Shared seasonal menu.",
                    "afterText": "Per-location menu toggles for Alder St and River Rd.",
                    "potentialImpact": "Requires location-scoped CMS items.",
                    "evidenceQuote": "Per-location menu toggles for Alder St and River Rd.",
                },
            ],
            "unchangedAreas": ["Overview"],
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", fake_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": {
                "overview": "Bakery website refresh.",
                "deliverables": "Five core pages.",
                "features": "Shared seasonal menu.",
                "constraints": "To be confirmed",
                "timeline": "To be confirmed",
                "responsibilities": "To be confirmed",
                "definitionOfDone": "To be confirmed",
            },
            "proposedRequestText": (
                "Add Stripe payment and pickup slots for celebration cakes. "
                "Per-location menu toggles for Alder St and River Rd."
            ),
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["analysisMode"] == "ai_verified"
    assert data["humanApprovalRequired"] is True
    assert len(data["entries"]) == 2
    assert all(entry["reviewState"] == "proposed" for entry in data["entries"])
    assert "Verified in proposed text" in data["entries"][0]["evidenceNote"]


def test_scope_compare_rules_fallback_and_validation(monkeypatch) -> None:
    client = _setup_client(monkeypatch, api_key="")

    bad = client.post(
        "/scope/compare",
        json={
            "baselineBrief": {},
            "proposedRequestText": "short",
        },
    )
    assert bad.status_code == 422

    ok = client.post(
        "/scope/compare",
        json={
            "baselineBrief": {
                "overview": "Bakery website refresh.",
                "deliverables": "Home and Menu pages.",
                "features": "Opening hours per location.",
                "constraints": "To be confirmed",
                "timeline": "To be confirmed",
                "responsibilities": "To be confirmed",
                "definitionOfDone": "To be confirmed",
            },
            "proposedRequestText": "Please also add wholesale newsletter signup and loyalty points.",
        },
    )
    assert ok.status_code == 200
    data = ok.json()
    assert data["analysisMode"] == "rules_only_fallback"
    assert data["humanApprovalRequired"] is True
    assert all(entry["reviewState"] == "proposed" for entry in data["entries"])