from __future__ import annotations

import logging
from datetime import date, datetime
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.attribution import utm_summary
from backend.db import analytics_dialect, db_connection

logger = logging.getLogger(__name__)

router = APIRouter()

MAX_LIMIT = 200


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _iso(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value)


def _sessions_with_utm_clause(mysql: bool) -> str:
    if mysql:
        return "JSON_LENGTH(utm) > 0"
    return "utm::text <> '{}' AND utm::text <> 'null'"


@router.get("/api/admin/campaign-access.php")
def campaign_access(
    request: Request,
    _admin: None = Depends(require_admin),
) -> JSONResponse:
    qp = request.query_params
    has_utm = qp.get("hasUtm", "1") not in ("0", "false", "no")
    try:
        limit = min(int(qp.get("limit", "100")), MAX_LIMIT)
    except ValueError:
        limit = 100
    try:
        offset = max(0, int(qp.get("offset", 0)))
    except ValueError:
        offset = 0

    mysql = analytics_dialect() == "mysql"
    where_parts: list[str] = []
    if has_utm:
        where_parts.append(_sessions_with_utm_clause(mysql))
    where = f"WHERE {' AND '.join(where_parts)}" if where_parts else ""

    sql = f"""
        SELECT session_id, first_path, last_path, referrer_host, utm, first_seen, last_seen, max_scroll
        FROM bomfim_sessions
        {where}
        ORDER BY last_seen DESC
        LIMIT %s OFFSET %s
    """
    count_sql = f"SELECT COUNT(*) AS n FROM bomfim_sessions {where}"

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(count_sql)
                total = int(cur.fetchone()["n"])
                cur.execute(sql, (limit, offset))
                rows = cur.fetchall()
    except Exception:
        logger.exception("admin campaign-access read")
        return _json(503, {"success": False, "message": "Não foi possível ler acessos."})

    sessions = []
    for row in rows:
        d = dict(row)
        sessions.append(
            {
                "sessionId": d["session_id"],
                "firstPath": d.get("first_path"),
                "lastPath": d.get("last_path"),
                "referrerHost": d.get("referrer_host"),
                "utm": d.get("utm") or {},
                "utmSummary": utm_summary(d.get("utm")),
                "firstSeen": _iso(d.get("first_seen")),
                "lastSeen": _iso(d.get("last_seen")),
                "maxScroll": d.get("max_scroll"),
            }
        )

    return _json(
        200,
        {
            "success": True,
            "sessions": sessions,
            "totalRows": total,
            "limit": limit,
            "offset": offset,
            "hasUtmFilter": has_utm,
        },
    )