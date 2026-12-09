from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.db import analytics_dialect, db_connection

logger = logging.getLogger(__name__)

router = APIRouter()

PIPELINE_STATUSES = frozenset({"novo", "contato_feito", "reuniao_marcada", "cliente"})

LEAD_LIST_SQL = """
    SELECT
        l.id,
        l.name,
        l.company,
        l.phone,
        l.email,
        l.kind,
        l.page_path,
        l.origin,
        l.destination,
        l.pipeline_status,
        l.created_at,
        l.test_mode,
        (
            SELECT h.changed_at
            FROM bomfim_lead_status_history h
            WHERE h.lead_id = l.id
            ORDER BY h.changed_at DESC, h.id DESC
            LIMIT 1
        ) AS status_changed_at
    FROM bomfim_leads l
    WHERE (%s OR NOT l.test_mode)
    ORDER BY l.created_at DESC
"""

LEAD_DETAIL_SQL = """
    SELECT
        l.id,
        l.request_id,
        l.session_id,
        l.page_path,
        l.kind,
        l.name,
        l.company,
        l.phone,
        l.email,
        l.origin,
        l.origin_cep,
        l.destination,
        l.destination_cep,
        l.test_mode,
        l.details,
        l.utm,
        l.pipeline_status,
        l.created_at
    FROM bomfim_leads l
    WHERE l.id = %s
"""

HISTORY_SQL = """
    SELECT id, status, changed_at
    FROM bomfim_lead_status_history
    WHERE lead_id = %s
    ORDER BY changed_at ASC, id ASC
"""


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _iso(value: Any) -> str | None:
    if value is None:
        return None
    return value.isoformat()


def _lead_summary(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "company": row["company"],
        "phone": row["phone"],
        "email": row["email"],
        "kind": row["kind"],
        "pagePath": row["page_path"],
        "origin": row["origin"],
        "destination": row["destination"],
        "pipelineStatus": row["pipeline_status"],
        "dataInclusao": _iso(row["created_at"]),
        "statusChangedAt": _iso(row.get("status_changed_at")),
        "testMode": bool(row["test_mode"]),
    }


def _lead_detail(row: dict[str, Any], history: list[dict[str, Any]]) -> dict[str, Any]:
    base = _lead_summary(row)
    base.update(
        {
            "requestId": str(row["request_id"]) if row.get("request_id") else None,
            "originCep": row.get("origin_cep"),
            "destinationCep": row.get("destination_cep"),
            "details": row.get("details") or {},
            "utm": row.get("utm") or {},
            "statusHistory": [
                {
                    "id": h["id"],
                    "status": h["status"],
                    "changedAt": _iso(h["changed_at"]),
                }
                for h in history
            ],
        }
    )
    return base


@router.get("/api/admin/leads.php")
def list_or_get_leads(
    request: Request,
    _admin: None = Depends(require_admin),
) -> JSONResponse:
    lead_id_raw = request.query_params.get("id")
    if lead_id_raw:
        try:
            lead_id = int(lead_id_raw)
        except ValueError:
            return _json(400, {"success": False, "message": "ID inválido."})

        try:
            with db_connection() as conn:
                with conn.cursor() as cur:
                    cur.execute(LEAD_DETAIL_SQL, (lead_id,))
                    row = cur.fetchone()
                    if not row:
                        return _json(404, {"success": False, "message": "Lead não encontrado."})
                    cur.execute(HISTORY_SQL, (lead_id,))
                    history = cur.fetchall()
        except Exception:
            logger.exception("Admin lead detail failed")
            return _json(503, {"success": False, "message": "Não foi possível carregar o lead."})

        return _json(200, {"success": True, "lead": _lead_detail(row, history)})

    include_test = request.query_params.get("includeTest") in ("1", "true", "yes")

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(LEAD_LIST_SQL, (include_test,))
                rows = cur.fetchall()
    except Exception:
        logger.exception("Admin leads list failed")
        return _json(503, {"success": False, "message": "Não foi possível listar os leads."})

    return _json(200, {"success": True, "leads": [_lead_summary(r) for r in rows]})


@router.patch("/api/admin/leads.php")
async def patch_lead_status(
    request: Request,
    _admin: None = Depends(require_admin),
) -> JSONResponse:
    try:
        body = await request.json()
    except Exception:
        return _json(400, {"success": False, "message": "JSON inválido."})

    if not isinstance(body, dict):
        return _json(400, {"success": False, "message": "Corpo inválido."})

    try:
        lead_id = int(body.get("id"))
    except (TypeError, ValueError):
        return _json(400, {"success": False, "message": "ID inválido."})

    status = body.get("pipelineStatus") or body.get("pipeline_status")
    if status not in PIPELINE_STATUSES:
        return _json(400, {"success": False, "message": "Status inválido."})

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT pipeline_status FROM bomfim_leads WHERE id = %s",
                    (lead_id,),
                )
                current = cur.fetchone()
                if not current:
                    return _json(404, {"success": False, "message": "Lead não encontrado."})

                if current["pipeline_status"] == status:
                    cur.execute(LEAD_DETAIL_SQL, (lead_id,))
                    row = cur.fetchone()
                    cur.execute(HISTORY_SQL, (lead_id,))
                    history = cur.fetchall()
                    conn.commit()
                    return _json(
                        200,
                        {
                            "success": True,
                            "lead": _lead_detail(row, history),
                            "unchanged": True,
                        },
                    )

                cur.execute(
                    "UPDATE bomfim_leads SET pipeline_status = %s WHERE id = %s",
                    (status, lead_id),
                )
                mysql = analytics_dialect() == "mysql"
                cur.execute(
                    """
                    INSERT INTO bomfim_lead_status_history (lead_id, status)
                    VALUES (%s, %s)
                    """,
                    (lead_id, status),
                )
                if mysql:
                    cur.execute(
                        """
                        SELECT changed_at FROM bomfim_lead_status_history
                        WHERE id = %s
                        """,
                        (cur.lastrowid,),
                    )
                    changed = cur.fetchone()
                else:
                    cur.execute(
                        """
                        SELECT changed_at FROM bomfim_lead_status_history
                        WHERE lead_id = %s AND status = %s
                        ORDER BY id DESC LIMIT 1
                        """,
                        (lead_id, status),
                    )
                    changed = cur.fetchone()
                cur.execute(LEAD_DETAIL_SQL, (lead_id,))
                row = cur.fetchone()
                cur.execute(HISTORY_SQL, (lead_id,))
                history = cur.fetchall()
            conn.commit()
    except Exception:
        logger.exception("Admin lead status update failed")
        return _json(503, {"success": False, "message": "Não foi possível atualizar o status."})

    lead = _lead_detail(row, history)
    lead["statusChangedAt"] = _iso(changed["changed_at"])
    return _json(200, {"success": True, "lead": lead})