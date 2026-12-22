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


def test_clarify_evaluate_valid_concrete_reply(monkeypatch) -> None:
    reply = "Use an inquiry form with date and guest count, with no payment checkout in phase one."

    def fake_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "decision_confirmed",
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
    assert data["suggestedStatus"] == "decision_confirmed"
    assert data["humanApprovalRequired"] is True
    assert data["extractedEvidenceQuote"] == reply
    assert data["evidenceOffset"]["start"] == 0


def test_clarify_evaluate_ambiguous_reply_downgrades_ai_confirmation(monkeypatch) -> None:
    def overly_optimistic_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "decision_confirmed",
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
    assert data["suggestedStatus"] == "needs_clarification"
    assert data["humanApprovalRequired"] is True


def test_clarify_evaluate_incomplete_and_irrelevant_replies(monkeypatch) -> None:
    def naive_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "suggestedStatus": "decision_confirmed",
            "explanation": "Client replied.",
            "followUpQuestion": None,
            "evidenceQuote": "Sounds good, thanks!",
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", naive_gemini)
    client = _setup_client(monkeypatch)

    resp_incomplete = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-1",
            "topic": "Cake Ordering Scope",
            "question": "Inquiry form or full online checkout?",
            "clientReply": "Sounds good!",
        },
    )
    assert resp_incomplete.status_code == 200
    assert resp_incomplete.json()["suggestedStatus"] == "answer_received_unresolved"

    resp_irrelevant = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-1",
            "topic": "Cake Ordering Scope",
            "question": "Inquiry form or full online checkout?",
            "clientReply": "I am travelling out of town this weekend, talk to you Tuesday.",
        },
    )
    assert resp_irrelevant.status_code == 200
    assert resp_irrelevant.json()["suggestedStatus"] == "answer_received_unresolved"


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
    assert data["suggestedStatus"] == "answer_received_unresolved"


def test_scope_compare_keeps_all_entries_proposed_and_calculates_impact(monkeypatch) -> None:
    def fake_gemini(*_args, **_kwargs) -> str:
        return json.dumps({
            "entries": [
                {
                    "kind": "added",
                    "area": "Stripe Checkout",
                    "targetBriefSection": "features",
                    "beforeText": None,
                    "afterText": "Add Stripe payment and pickup slots for celebration cakes.",
                    "potentialImpact": "Adds payment setup and pickup scheduling logic.",
                    "evidenceQuote": "Add Stripe payment and pickup slots for celebration cakes.",
                },
                {
                    "kind": "modified",
                    "area": "Menu editing",
                    "targetBriefSection": "features",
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
    assert data["impactSummary"]["addedCount"] == 1
    assert data["impactSummary"]["modifiedCount"] == 1
    assert data["impactSummary"]["removedCount"] == 0
    assert data["impactSummary"]["overallRiskLevel"] == "medium"
    assert "features" in data["impactSummary"]["affectedSections"]


def test_scope_compare_multiline_removal_targets_single_line_only(monkeypatch) -> None:
    client = _setup_client(monkeypatch, api_key="")
    baseline = {
        "overview": "Customer web portal.",
        "deliverables": "Home and About pages.",
        "features": "Online checkout\nCustomer login\nNewsletter signup",
        "constraints": "To be confirmed",
        "timeline": "To be confirmed",
        "responsibilities": "To be confirmed",
        "definitionOfDone": "To be confirmed",
    }

    resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": baseline,
            "proposedRequestText": "Remove online checkout from the project features.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    removed_entries = [e for e in data["entries"] if e["kind"] == "removed"]
    assert len(removed_entries) == 1
    assert removed_entries[0]["beforeText"] == "Online checkout"
    assert "\n" not in removed_entries[0]["beforeText"]
    assert removed_entries[0]["targetBriefSection"] == "features"

    # Multiple simultaneous removals
    multi_resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": baseline,
            "proposedRequestText": "Remove online checkout and newsletter signup.",
        },
    )
    assert multi_resp.status_code == 200
    multi_removed = [e for e in multi_resp.json()["entries"] if e["kind"] == "removed"]
    assert {e["beforeText"] for e in multi_removed} == {
        "Online checkout",
        "Newsletter signup",
    }

    # Missing removal item must leave beforeText as None (not delete wrong item)
    missing_resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": baseline,
            "proposedRequestText": "Remove mobile dark mode from the application.",
        },
    )
    assert missing_resp.status_code == 200
    missing_removed = [e for e in missing_resp.json()["entries"] if e["kind"] == "removed"]
    assert len(missing_removed) == 1
    assert missing_removed[0]["beforeText"] is None


def test_scope_compare_rules_fallback_detects_addition_removal_and_no_change(monkeypatch) -> None:
    client = _setup_client(monkeypatch, api_key="")

    bad = client.post(
        "/scope/compare",
        json={
            "baselineBrief": {},
            "proposedRequestText": "short",
        },
    )
    assert bad.status_code == 422

    baseline = {
        "overview": "Bakery website refresh.",
        "deliverables": "Home and Menu pages.\nPrinted catering brochure.",
        "features": "Opening hours per location.",
        "constraints": "To be confirmed",
        "timeline": "To be confirmed",
        "responsibilities": "To be confirmed",
        "definitionOfDone": "To be confirmed",
    }

    diff_resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": baseline,
            "proposedRequestText": (
                "Keep Home and Menu pages and opening hours per location. "
                "Drop the printed catering brochure. "
                "Add wholesale newsletter signup and loyalty points."
            ),
        },
    )
    assert diff_resp.status_code == 200
    diff_data = diff_resp.json()
    assert diff_data["analysisMode"] == "rules_only_fallback"
    assert diff_data["humanApprovalRequired"] is True
    kinds = {e["kind"] for e in diff_data["entries"]}
    assert "added" in kinds
    assert "removed" in kinds
    assert diff_data["impactSummary"]["overallRiskLevel"] == "high"

    same_resp = client.post(
        "/scope/compare",
        json={
            "baselineBrief": baseline,
            "proposedRequestText": (
                "Home and Menu pages. Printed catering brochure. Opening hours per location."
            ),
        },
    )
    assert same_resp.status_code == 200
    same_data = same_resp.json()
    assert same_data["entries"] == []
    assert same_data["impactSummary"]["overallRiskLevel"] == "none"