from collections import defaultdict, deque
import threading
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse, Response
from app.core.errors import AppError, error_payload
from app.core.settings import get_settings


class SlidingWindowRateLimiter:
    """Lightweight in-memory per-IP rate limiter for API protection."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, client_key: str, max_requests: int, window_seconds: float = 60.0) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise AppError(
                    status_code=429,
                    code="RATE_LIMIT_EXCEEDED",
                    message="Too many requests. Please wait a moment and try again.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()


def enforce_rate_limit(request: Request) -> None:
    settings = get_settings()
    client_host = request.client.host if request.client else "unknown"
    rate_limiter.check(client_host, max_requests=settings.rate_limit_per_minute)


class PayloadSizeLimitMiddleware(BaseHTTPMiddleware):
    """Rejects oversized request bodies before JSON parsing."""

    async def dispatch(self, request: Request, call_next) -> Response:
        settings = get_settings()
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                if int(content_length) > settings.max_payload_bytes:
                    return JSONResponse(
                        status_code=413,
                        content=error_payload(
                            "PAYLOAD_TOO_LARGE",
                            f"Request payload exceeds the {settings.max_payload_bytes:,}-byte limit.",
                        ),
                    )
            except ValueError:
                return JSONResponse(
                    status_code=400,
                    content=error_payload(
                        "INVALID_CONTENT_LENGTH",
                        "Invalid Content-Length header.",
                    ),
                )
        return await call_next(request)