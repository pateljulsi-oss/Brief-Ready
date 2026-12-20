import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("briefready.api")


class AppError(Exception):
    """Structured application error compatible with frontend error extraction."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


def error_payload(code: str, message: str) -> dict[str, str]:
    """
    Returns both `detail` and `message` so FastAPI callers and
    `frontend/src/utils/apiResponseGuard.ts` always receive readable text.
    """
    return {
        "detail": message,
        "message": message,
        "code": code,
    }


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload(exc.code, exc.message),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        first_error = exc.errors()[0] if exc.errors() else None
        if first_error and isinstance(first_error, dict):
            loc = ".".join(str(part) for part in first_error.get("loc", []) if part != "body")
            msg = str(first_error.get("msg", "Invalid request input."))
            readable = f"{loc}: {msg}" if loc else msg
        else:
            readable = "Request validation failed. Check the submitted fields."
        return JSONResponse(
            status_code=422,
            content=error_payload("VALIDATION_ERROR", readable),
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_error(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        message = str(exc.detail) if exc.detail else "HTTP request error."
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload("HTTP_ERROR", message),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(
        request: Request, _exc: Exception
    ) -> JSONResponse:
        # Never log request bodies or leak internal stack traces to callers.
        logger.error("Unhandled server error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content=error_payload(
                "INTERNAL_SERVER_ERROR",
                "An unexpected server error occurred. Please try again.",
            ),
        )