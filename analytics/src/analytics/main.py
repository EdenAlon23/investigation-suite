"""
FastAPI entry point.

WHY a separate Python service: the graph/AML/NLP ecosystem (networkx, pandas, spaCy-like tooling)
is Python-first. The .NET API stays the system of record (auth, cases, audit); analytics is a
stateless compute service it calls over an internal network. Analytics never talks to the browser.
"""

import secrets
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, status

from analytics.routers import health
from analytics.settings import Settings, get_settings


def require_service_token(
    settings: Annotated[Settings, Depends(get_settings)],
    x_service_token: Annotated[str | None, Header()] = None,
) -> None:
    # Constant-time compare: no timing side channel on the token.
    expected = settings.service_token
    if x_service_token is None or not secrets.compare_digest(x_service_token, expected):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)


def create_app() -> FastAPI:
    settings = get_settings()
    is_dev = settings.environment == "development"
    app = FastAPI(
        title="Investigation Suite Analytics",
        version="0.1.0",
        # Interactive docs only in development.
        docs_url="/docs" if is_dev else None,
        redoc_url=None,
        openapi_url="/openapi.json" if is_dev else None,
    )
    app.include_router(health.router)  # unauthenticated: used by Docker/Azure probes
    # Module routers (chaintrace, bank, timeline, extractor) mount here with
    # dependencies=[Depends(require_service_token)].
    return app


app = create_app()
