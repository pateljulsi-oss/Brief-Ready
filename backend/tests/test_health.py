from fastapi.testclient import TestClient
from app.core.security import rate_limiter
from app.core.settings import get_settings
from app.main import create_app


def test_health_endpoint_without_api_key(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()
    client = TestClient(create_app())

    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "briefready-backend"
    assert data["geminiConfigured"] is False
    assert data["mode"] == "rules_only_ready"


def test_health_endpoint_never_leaks_api_key(monkeypatch) -> None:
    fake_secret = "AIzaSy-FAKE-TEST-SECRET-DO-NOT-LEAK"
    monkeypatch.setenv("GEMINI_API_KEY", fake_secret)
    get_settings.cache_clear()
    client = TestClient(create_app())

    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["geminiConfigured"] is True
    assert fake_secret not in response.text


def test_unknown_route_returns_consistent_error_envelope() -> None:
    get_settings.cache_clear()
    client = TestClient(create_app())

    response = client.get("/does-not-exist")
    assert response.status_code == 404
    data = response.json()
    assert "detail" in data
    assert "message" in data
    assert data["code"] == "HTTP_ERROR"


def test_cors_allows_configured_frontend_origin() -> None:
    get_settings.cache_clear()
    client = TestClient(create_app())

    response = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_rate_limiter_blocks_excess_requests() -> None:
    rate_limiter.reset()
    for _ in range(3):
        rate_limiter.check("127.0.0.1", max_requests=3, window_seconds=60.0)

    try:
        rate_limiter.check("127.0.0.1", max_requests=3, window_seconds=60.0)
        assert False, "Expected rate limiter to raise AppError"
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 429
        assert getattr(exc, "code", None) == "RATE_LIMIT_EXCEEDED"
    finally:
        rate_limiter.reset()