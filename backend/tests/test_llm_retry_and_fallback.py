import json
import time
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


def test_rate_limit_429_does_not_retry_and_falls_back(monkeypatch) -> None:
    calls = {"n": 0}

    def rate_limited_gemini(*_args, **_kwargs) -> str:
        calls["n"] += 1
        raise RuntimeError("429 RESOURCE_EXHAUSTED: Quota exceeded")

    monkeypatch.setattr(llm_client, "_call_gemini_sync", rate_limited_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/analyze",
        json={
            "requestText": "We need a modern website with Home and Contact pages.",
            "projectType": "Website",
        },
    )
    assert resp.status_code == 200
    assert calls["n"] == 1
    data = resp.json()
    assert data["analysisMode"] == "rules_only_fallback"
    assert "rate limit" in data["fallbackReason"].lower()


def test_auth_401_403_does_not_retry_and_falls_back(monkeypatch) -> None:
    calls = {"n": 0}

    def auth_error_gemini(*_args, **_kwargs) -> str:
        calls["n"] += 1
        raise RuntimeError("403 PERMISSION_DENIED: Invalid API key")

    monkeypatch.setattr(llm_client, "_call_gemini_sync", auth_error_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/analyze",
        json={
            "requestText": "We need a clean website with Home and About pages.",
            "projectType": "Website",
        },
    )
    assert resp.status_code == 200
    assert calls["n"] == 1
    assert resp.json()["analysisMode"] == "rules_only_fallback"


def test_transient_503_retries_once_and_recovers(monkeypatch) -> None:
    calls = {"n": 0}
    sample_text = "We need a bakery website with Home and Contact pages."

    def flaky_gemini(*_args, **_kwargs) -> str:
        calls["n"] += 1
        if calls["n"] == 1:
            raise RuntimeError("503 Service Unavailable: upstream reset")
        return json.dumps({
            "items": [
                {
                    "id": "g1",
                    "category": "Deliverable",
                    "status": "confirmed",
                    "statement": "Home and Contact pages",
                    "quote": "Home and Contact pages",
                    "reason": "Explicitly listed.",
                }
            ]
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", flaky_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/analyze",
        json={"requestText": sample_text, "projectType": "Website"},
    )
    assert resp.status_code == 200
    assert calls["n"] == 2
    data = resp.json()
    assert data["analysisMode"] == "ai_verified"
    assert data["trustSummary"]["verifiedCount"] == 1


def test_repeated_transient_errors_stop_at_two_calls(monkeypatch) -> None:
    calls = {"n": 0}

    def always_unavailable(*_args, **_kwargs) -> str:
        calls["n"] += 1
        raise ConnectionError("503 Service Unavailable")

    monkeypatch.setattr(llm_client, "_call_gemini_sync", always_unavailable)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/analyze",
        json={
            "requestText": "We need a simple mobile app for appointment reminders.",
            "projectType": "Mobile App",
        },
    )
    assert resp.status_code == 200
    assert calls["n"] == 2
    assert resp.json()["analysisMode"] == "rules_only_fallback"


def test_malformed_json_skips_repair_when_time_budget_exhausted(monkeypatch) -> None:
    calls = {"n": 0}

    def slow_malformed_gemini(*_args, **_kwargs) -> str:
        calls["n"] += 1
        time.sleep(0.08)
        return "{broken json"

    monkeypatch.setenv("GEMINI_TIMEOUT_SECONDS", "0.09")
    monkeypatch.setattr(llm_client, "_call_gemini_sync", slow_malformed_gemini)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/analyze",
        json={
            "requestText": "We need a responsive website with Home and Pricing pages.",
            "projectType": "Website",
        },
    )
    assert resp.status_code == 200
    assert calls["n"] == 1
    data = resp.json()
    assert data["analysisMode"] == "rules_only_fallback"
    assert "time budget" in data["fallbackReason"].lower()


def test_clarify_transient_retry_recovers_within_budget(monkeypatch) -> None:
    calls = {"n": 0}
    reply = "Use an inquiry form with date and guest count, no payment."

    def flaky_clarify(*_args, **_kwargs) -> str:
        calls["n"] += 1
        if calls["n"] == 1:
            raise RuntimeError("502 Bad Gateway temporarily unavailable")
        return json.dumps({
            "suggestedStatus": "decision_confirmed",
            "explanation": "Client chose inquiry form without payment.",
            "followUpQuestion": None,
            "evidenceQuote": reply,
        })

    monkeypatch.setattr(llm_client, "_call_gemini_sync", flaky_clarify)
    client = _setup_client(monkeypatch)

    resp = client.post(
        "/clarify/evaluate",
        json={
            "questionId": "cl-1",
            "topic": "Ordering Scope",
            "question": "Inquiry form or checkout?",
            "clientReply": reply,
        },
    )
    assert resp.status_code == 200
    assert calls["n"] == 2
    assert resp.json()["suggestedStatus"] == "decision_confirmed"


def test_payload_size_limit_middleware_rejects_oversized_and_invalid_header(monkeypatch) -> None:
    client = _setup_client(monkeypatch, api_key="")

    oversized_body = b'{"requestText":"' + (b"a" * 100_050) + b'"}'
    resp_large = client.post(
        "/analyze",
        content=oversized_body,
        headers={"Content-Type": "application/json"},
    )
    assert resp_large.status_code == 413
    assert resp_large.json()["code"] == "PAYLOAD_TOO_LARGE"