from __future__ import annotations

import json
import logging
import secrets
from typing import Any
from urllib.parse import urlparse

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from backend.config import get_settings
from backend.db import analytics_dialect, db_connection, json_param
from backend.sql_compat import telemetry_session_sql
from backend.validators import filter_utm, normalize_landing_path, valid_uuid_v4

logger = logging.getLogger(__name__)

router = APIRouter()


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _expected_origin(request: Request) -> str:
    settings = get_settings()
    if settings.bomfim_site_origin:
        origins = [o.strip() for o in settings.bomfim_site_origin.split(",") if o.strip()]
        if origins:
            return origins[0]
    host = request.headers.get("host", "")
    scheme = request.headers.get("x-forwarded-proto", "http")
    return f"{scheme}://{host}"


def _origin_allowed(request: Request) -> bool:
    settings = get_settings()
    origin = request.headers.get("origin", "")
    if not origin:
        return True
    allowed = [o.strip() for o in (settings.bomfim_site_origin or "").split(",") if o.strip()]
    if not allowed:
        return secrets.compare_digest(origin, _expected_origin(request))
    return any(secrets.compare_digest(origin, o) for o in allowed)


@router.post("/api/campaign-touch.php")
async def campaign_touch(request: Request) -> JSONResponse:
    if not _origin_allowed(request):
        return _json(403, {"success": False})

    body = await request.body()
    if len(body) > 8000:
        return _json(413, {"success": False})

    try:
        input_data = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _json(400, {"success": False})
    if not isinstance(input_data, dict):
        return _json(400, {"success": False})

    session_id = valid_uuid_v4(input_data.get("sessionId"))
    path = normalize_landing_path(input_data.get("path") or input_data.get("pagePath"))
    utm = filter_utm(input_data.get("utm"))
    if not session_id or not path:
        return _json(422, {"success": False})
    if not utm:
        return _json(200, {"success": True, "skipped": True})

    referrer = (input_data.get("referrer") or "")[:500]
    ref_host = urlparse(referrer).hostname if referrer else None

    mysql = analytics_dialect() == "mysql"
    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    telemetry_session_sql(mysql),
                    (session_id, path, path, ref_host, json_param(utm)),
                )
            conn.commit()
        return _json(200, {"success": True})
    except Exception:
        logger.exception("campaign touch failed")
        return _json(503, {"success": False})