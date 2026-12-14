from __future__ import annotations

import json
import logging
import secrets
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from backend.config import get_settings
from backend.db import analytics_dialect, db_connection, json_param
from backend.sql_compat import telemetry_event_sql, telemetry_session_sql
from backend.validators import filter_utm, normalize_landing_path, valid_uuid_v4

logger = logging.getLogger(__name__)

router = APIRouter()


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _origin_allowed(request: Request) -> bool:
    settings = get_settings()
    origin = request.headers.get("origin", "")
    if not origin:
        return True
    allowed = [o.strip() for o in (settings.bomfim_site_origin or "").split(",") if o.strip()]
    if not allowed:
        host = request.headers.get("host", "")
        scheme = request.headers.get("x-forwarded-proto", "http")
        return secrets.compare_digest(origin, f"{scheme}://{host}")
    return any(secrets.compare_digest(origin, o) for o in allowed)


@router.post("/api/page-view.php")
async def record_page_view(request: Request) -> JSONResponse:
    """Contagem de visitas por página (bomfim_events.page_view) — sem heatmap/consent."""
    if not _origin_allowed(request):
        return _json(403, {"success": False})

    body = await request.body()
    if len(body) > 4000:
        return _json(413, {"success": False})

    try:
        input_data = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _json(400, {"success": False})
    if not isinstance(input_data, dict):
        return _json(400, {"success": False})

    path = normalize_landing_path(input_data.get("path"))
    if not path or path.startswith("/admin"):
        return _json(200, {"success": True, "skipped": True})

    session_id = valid_uuid_v4(input_data.get("sessionId"))
    utm = filter_utm(input_data.get("utm"))
    referrer_host = (input_data.get("referrerHost") or "")[:253] or None

    mysql = analytics_dialect() == "mysql"
    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                if session_id:
                    cur.execute(
                        telemetry_session_sql(mysql),
                        (session_id, path, path, referrer_host, json_param(utm)),
                    )
                cur.execute(
                    telemetry_event_sql(mysql),
                    (session_id, path, "page_view", None, None, json_param({})),
                )
            conn.commit()
        return _json(200, {"success": True})
    except Exception:
        logger.exception("page view record failed")
        return _json(503, {"success": False})