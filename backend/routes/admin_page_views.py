from __future__ import annotations

import logging
import re
from datetime import date, datetime, timedelta
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.db import analytics_dialect, db_connection

logger = logging.getLogger(__name__)

router = APIRouter()


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _parse_date(raw: str | None) -> date | None:
    if not raw:
        return None
    raw = raw.strip()[:10]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError:
        return None


@router.get("/api/admin/page-views.php")
def page_views_summary(
    request: Request,
    _admin: None = Depends(require_admin),
) -> JSONResponse:
    qp = request.query_params
    until = _parse_date(qp.get("until")) or date.today()
    since = _parse_date(qp.get("since")) or (until - timedelta(days=6))

    if since > until:
        return _json(400, {"success": False, "message": "Período inválido."})

    mysql = analytics_dialect() == "mysql"
    if mysql:
        date_clause = "DATE(created_at) BETWEEN %s AND %s"
    else:
        date_clause = "created_at::date BETWEEN %s AND %s"

    group_path = "page_path(191)" if mysql else "page_path"
    path_expr = "SUBSTRING(page_path, 1, 191)" if mysql else "page_path"
    sql = f"""
        SELECT
            MIN(page_path) AS page_path,
            COUNT(*) AS views,
            COUNT(DISTINCT session_id) AS unique_sessions
        FROM bomfim_events
        WHERE event_type = 'page_view'
          AND {date_clause}
        GROUP BY {path_expr if mysql else group_path}
        ORDER BY views DESC
        LIMIT 200
    """
    total_sql = f"""
        SELECT
            COUNT(*) AS views,
            COUNT(DISTINCT session_id) AS unique_sessions
        FROM bomfim_events
        WHERE event_type = 'page_view'
          AND {date_clause}
    """

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(total_sql, (since, until))
                total_row = dict(cur.fetchone())
                cur.execute(sql, (since, until))
                rows = [dict(r) for r in cur.fetchall()]
    except Exception:
        logger.exception("admin page-views summary")
        return _json(503, {"success": False, "message": "Não foi possível ler visitas."})

    pages = [
        {
            "pagePath": str(r.get("page_path") or "—"),
            "views": int(r.get("views") or 0),
            "uniqueSessions": int(r.get("unique_sessions") or 0),
        }
        for r in rows
    ]

    return _json(
        200,
        {
            "success": True,
            "since": since.isoformat(),
            "until": until.isoformat(),
            "totalViews": int(total_row.get("views") or 0),
            "totalUniqueSessions": int(total_row.get("unique_sessions") or 0),
            "pages": pages,
        },
    )