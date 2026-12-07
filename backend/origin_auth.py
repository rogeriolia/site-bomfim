from __future__ import annotations

import secrets

from fastapi import Request

from backend.config import Settings


def _split_origins(value: str) -> list[str]:
    return [part.strip() for part in value.split(",") if part.strip()]


def _origin_matches(got: str, allowed: str) -> bool:
    if len(got) != len(allowed):
        return False
    return secrets.compare_digest(got, allowed)


def request_origin_allowed(request: Request, settings: Settings) -> bool:
    origin = request.headers.get("origin", "")
    if not origin:
        return True
    configured = settings.bomfim_site_origin.strip()
    if not configured:
        return True
    return any(_origin_matches(origin, item) for item in _split_origins(configured))


def expected_origin(request: Request, settings: Settings) -> str:
    """Single origin for endpoints that compare against one expected value (e.g. telemetry)."""
    if settings.bomfim_site_origin.strip():
        return _split_origins(settings.bomfim_site_origin)[0]
    host = request.headers.get("host", "")
    scheme = request.headers.get("x-forwarded-proto", "http").split(",")[0].strip() or "http"
    return f"{scheme}://{host}"