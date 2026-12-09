from __future__ import annotations

import logging
import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.config import get_settings
from backend.db import db_connection
from backend.db_backend import count_expr

logger = logging.getLogger(__name__)

router = APIRouter()

MAX_LIMIT = 200

ANALYTICS_TABLES: dict[str, dict[str, str]] = {
    "bomfim_leads": {
        "label": "bomfim_leads",
        "description": "Leads capturados pelos formulários.",
        "orderBy": "created_at DESC",
    },
    "bomfim_lead_status_history": {
        "label": "bomfim_lead_status_history",
        "description": "Histórico de status do pipeline comercial.",
        "orderBy": "changed_at DESC",
    },
    "bomfim_sessions": {
        "label": "bomfim_sessions",
        "description": "Sessões de navegação (telemetria).",
        "orderBy": "last_seen DESC",
    },
    "bomfim_events": {
        "label": "bomfim_events",
        "description": "Eventos de página (views, cliques, conversões).",
        "orderBy": "created_at DESC",
    },
    "bomfim_coverage_checks": {
        "label": "bomfim_coverage_checks",
        "description": "Consultas de cobertura por CEP/cidade.",
        "orderBy": "created_at DESC",
    },
    "bomfim_coverage_base": {
        "label": "bomfim_coverage_base",
        "description": "Base de cobertura por faixa de CEP.",
        "orderBy": "id DESC",
    },
}


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _cell(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (dict, list)):
        return value
    return value


def _serialize_row(row: dict[str, Any]) -> dict[str, Any]:
    return {key: _cell(val) for key, val in row.items()}


@router.get("/api/admin/analytics.php")
def analytics_catalog_or_rows(
    request: Request,
    _admin: None = Depends(require_admin),
) -> JSONResponse:
    table = (request.query_params.get("table") or "").strip()

    if not table:
        tables = [
            {
                "id": key,
                "label": meta["label"],
                "description": meta["description"],
            }
            for key, meta in ANALYTICS_TABLES.items()
        ]
        return _json(
            200,
            {
                "success": True,
                "database": "bomfim_analytics",
                "tables": tables,
            },
        )

    if table not in ANALYTICS_TABLES:
        return _json(400, {"success": False, "message": "Tabela inválida."})

    try:
        limit = min(int(request.query_params.get("limit", "100")), MAX_LIMIT)
    except ValueError:
        limit = 100

    meta = ANALYTICS_TABLES[table]
    url = get_settings().bomfim_database_url
    sql = f"SELECT * FROM {table} ORDER BY {meta['orderBy']} LIMIT %s"

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(sql, (limit,))
                rows = cur.fetchall()
                cur.execute(f"SELECT {count_expr(url)} AS n FROM {table}")
                total = int(cur.fetchone()["n"])
    except Exception:
        logger.exception("admin analytics table read: %s", table)
        return _json(503, {"success": False, "message": "Não foi possível ler a tabela."})

    serialized = [_serialize_row(dict(row)) for row in rows]
    columns = list(serialized[0].keys()) if serialized else []

    return _json(
        200,
        {
            "success": True,
            "database": "bomfim_analytics",
            "table": table,
            "label": meta["label"],
            "description": meta["description"],
            "columns": columns,
            "rows": serialized,
            "totalRows": total,
            "limit": limit,
        },
    )