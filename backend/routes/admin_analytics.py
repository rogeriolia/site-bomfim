from __future__ import annotations

import json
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

DATABASE_LABEL = "Dados"

ANALYTICS_TABLES: dict[str, dict[str, str]] = {
    "bomfim_leads": {
        "label": "Leads (tags e UTMs)",
        "description": "Envios de formulário com page_url, referrer e UTMs gravados no banco.",
        "orderBy": "created_at DESC",
        "attributionHint": (
            "Colunas em destaque: URL com tags, referrer e Tags / campanha. "
            "Leads antigos podem estar vazios; teste um envio com ?utm_source=teste na URL do site."
        ),
    },
    "bomfim_lead_status_history": {
        "label": "Histórico do pipeline",
        "description": "Histórico de status do pipeline comercial.",
        "orderBy": "changed_at DESC",
    },
    "bomfim_sessions": {
        "label": "Sessões",
        "description": "Sessões de navegação (telemetria).",
        "orderBy": "last_seen DESC",
    },
    "bomfim_events": {
        "label": "Eventos",
        "description": "Eventos de página (views, cliques, conversões).",
        "orderBy": "created_at DESC",
    },
    "bomfim_coverage_checks": {
        "label": "Consultas de cobertura",
        "description": "Consultas de cobertura por CEP/cidade.",
        "orderBy": "created_at DESC",
    },
    "bomfim_coverage_base": {
        "label": "Base de CEPs",
        "description": "Base de cobertura por faixa de CEP.",
        "orderBy": "id DESC",
    },
}

LEADS_PREFERRED_COLUMNS = [
    "id",
    "created_at",
    "name",
    "phone",
    "email",
    "company",
    "kind",
    "page_path",
    "page_url",
    "referrer",
    "utm_resumo",
    "utm",
    "pipeline_status",
    "test_mode",
    "session_id",
    "origin",
    "destination",
    "origin_cep",
    "destination_cep",
    "details",
]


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


def _parse_utm(value: Any) -> dict[str, Any]:
    if value is None:
        return {}
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except json.JSONDecodeError:
            return {}
    return {}


def _utm_summary(utm: Any) -> str | None:
    data = _parse_utm(utm)
    if not data:
        return None
    parts: list[str] = []
    for key, val in data.items():
        if val is None or str(val).strip() == "":
            continue
        parts.append(f"{key}={val}")
    return " · ".join(parts) if parts else None


def _reorder_columns(columns: list[str], preferred: list[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for col in preferred:
        if col in columns and col not in seen:
            ordered.append(col)
            seen.add(col)
    for col in columns:
        if col not in seen:
            ordered.append(col)
            seen.add(col)
    return ordered


def _serialize_row(row: dict[str, Any], *, table: str) -> dict[str, Any]:
    out = {key: _cell(val) for key, val in row.items()}
    if table == "bomfim_leads":
        out["utm_resumo"] = _utm_summary(out.get("utm"))
    return out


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
                "databaseLabel": DATABASE_LABEL,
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

    serialized = [_serialize_row(dict(row), table=table) for row in rows]
    columns = list(serialized[0].keys()) if serialized else []
    if table == "bomfim_leads":
        columns = _reorder_columns(columns, LEADS_PREFERRED_COLUMNS)

    payload: dict[str, Any] = {
        "success": True,
        "database": "bomfim_analytics",
        "databaseLabel": DATABASE_LABEL,
        "table": table,
        "tableLabel": meta["label"],
        "label": meta["label"],
        "description": meta["description"],
        "columns": columns,
        "rows": serialized,
        "totalRows": total,
        "limit": limit,
    }
    if meta.get("attributionHint"):
        payload["attributionHint"] = meta["attributionHint"]

    return _json(200, payload)