import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.errors import register_exception_handlers
from app.core.security import PayloadSizeLimitMiddleware
from app.core.settings import get_settings
from app.routes import analyze, clarify, export, health, scope

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Evidence-based project scope intelligence API.",
    )

    app.add_middleware(PayloadSizeLimitMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
        expose_headers=["Content-Disposition"],
    )

    register_exception_handlers(app)
    app.include_router(health.router)
    app.include_router(analyze.router)
    app.include_router(clarify.router)
    app.include_router(scope.router)
    app.include_router(export.router)
    return app


app = create_app()