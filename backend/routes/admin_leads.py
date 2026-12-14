from __future__ import annotations

import logging
import re
from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.attribution import attribution_payload_from_row
from backend.db import analytics_dialect, db_connection

logger = logging.getLogger(__name__)

router = APIRouter()

PIPELINE_STATUSES = frozenset(
    {"novo", "tentativa_contato", "enviado_comercial", "nao_qualificado"}
)
LEAD_KINDS = frozenset({"cotacao", "embarques-frequentes", "comercial"})

QUAL_LIST_COLUMNS = """
        l.has_demand,
        l.indicated_unit_code,
        l.contract_potential_brl,
"""

LEAD_DETAIL_SQL = f"""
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
        l.page_url,
        l.referrer,
        l.pipeline_status,
{QUAL_LIST_COLUMNS}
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

LIST_FROM_SQL = f"""
    FROM bomfim_leads l
    WHERE {{where}}
"""


def _parse_date_param(raw: str | None) -> date | None:
    if not raw:
        return None
    raw = raw.strip()[:10]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError:
        return None


def _parse_list_params(
    request: Request,
) -> tuple[dict[str, Any] | None, str | None]:
    qp = request.query_params
    include_test = qp.get("includeTest") in ("1", "true", "yes")

    status = qp.get("status") or qp.get("pipelineStatus")
    if status == "":
        status = None
    if status and status not in PIPELINE_STATUSES:
        return None, "Status inválido."

    kind = qp.get("kind")
    if kind == "":
        kind = None
    if kind and kind not in LEAD_KINDS:
        return None, "Tipo inválido."

    page_path = qp.get("pagePath") or qp.get("page_path")
    if page_path == "":
        page_path = None
    if page_path and len(page_path) > 500:
        return None, "Página inválida."

    q = (qp.get("q") or "").strip()
    if len(q) > 120:
        q = q[:120]

    since = _parse_date_param(qp.get("since"))
    until = _parse_date_param(qp.get("until"))
    if qp.get("since") and since is None:
        return None, "Data inicial inválida."
    if qp.get("until") and until is None:
        return None, "Data final inválida."

    try:
        limit = min(500, max(1, int(qp.get("limit", 100))))
    except (TypeError, ValueError):
        limit = 100
    try:
        offset = max(0, int(qp.get("offset", 0)))
    except (TypeError, ValueError):
        offset = 0

    has_attribution = qp.get("hasAttribution")
    if has_attribution in ("", None):
        has_attribution_filter = None
    elif has_attribution in ("1", "true", "yes"):
        has_attribution_filter = True
    elif has_attribution in ("0", "false", "no"):
        has_attribution_filter = False
    else:
        return None, "Filtro de atribuição inválido."

    return {
        "include_test": include_test,
        "status": status,
        "kind": kind,
        "page_path": page_path,
        "q": q or None,
        "since": since,
        "until": until,
        "limit": limit,
        "offset": offset,
        "has_attribution": has_attribution_filter,
    }, None


def _attribution_sql(mysql: bool, want: bool) -> str:
    utm_nonempty = "JSON_LENGTH(l.utm) > 0" if mysql else "(l.utm::text <> '{}' AND l.utm IS NOT NULL)"
    has = (
        f"((l.page_url IS NOT NULL AND TRIM(l.page_url) <> '') "
        f"OR (l.referrer IS NOT NULL AND TRIM(l.referrer) <> '') "
        f"OR ({utm_nonempty}))"
    )
    return has if want else f"NOT {has}"


def _build_list_filters(params: dict[str, Any]) -> tuple[str, list[Any], str, list[Any]]:
    mysql = analytics_dialect() == "mysql"
    clauses = ["(%s OR NOT l.test_mode)"]
    args: list[Any] = [params["include_test"]]

    if params["status"]:
        clauses.append("l.pipeline_status = %s")
        args.append(params["status"])
    if params["kind"]:
        clauses.append("l.kind = %s")
        args.append(params["kind"])
    if params["page_path"]:
        clauses.append("l.page_path = %s")
        args.append(params["page_path"])
    if params["since"]:
        if mysql:
            clauses.append("DATE(l.created_at) >= %s")
        else:
            clauses.append("l.created_at::date >= %s")
        args.append(params["since"])
    if params["until"]:
        if mysql:
            clauses.append("DATE(l.created_at) <= %s")
        else:
            clauses.append("l.created_at::date <= %s")
        args.append(params["until"])
    if params.get("has_attribution") is not None:
        clauses.append(_attribution_sql(mysql, params["has_attribution"]))
    if params["q"]:
        pattern = f"%{params['q']}%"
        if mysql:
            clauses.append(
                "(l.company LIKE %s OR l.name LIKE %s OR l.phone LIKE %s OR l.email LIKE %s)"
            )
        else:
            clauses.append(
                "(l.company ILIKE %s OR l.name ILIKE %s OR l.phone ILIKE %s OR l.email ILIKE %s)"
            )
        args.extend([pattern, pattern, pattern, pattern])

    where = " AND ".join(clauses)
    count_sql = f"SELECT COUNT(*) AS total {LIST_FROM_SQL.format(where=where)}"

    list_sql = f"""
    SELECT
        l.id,
        l.name,
        l.company,
        l.phone,
        l.email,
        l.kind,
        l.page_path,
        l.utm,
        l.page_url,
        l.referrer,
        l.origin,
        l.destination,
        l.pipeline_status,
{QUAL_LIST_COLUMNS}
        l.created_at,
        l.test_mode,
        (
            SELECT h.changed_at
            FROM bomfim_lead_status_history h
            WHERE h.lead_id = l.id
            ORDER BY h.changed_at DESC, h.id DESC
            LIMIT 1
        ) AS status_changed_at
    {LIST_FROM_SQL.format(where=where)}
    ORDER BY l.created_at DESC
    LIMIT %s OFFSET %s
    """
    return list_sql, args + [params["limit"], params["offset"]], count_sql, args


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


def _qualification_payload(row: dict[str, Any]) -> dict[str, Any]:
    has_demand = row.get("has_demand")
    if has_demand is not None:
        has_demand = bool(has_demand)
    potential = row.get("contract_potential_brl")
    return {
        "hasDemand": has_demand,
        "indicatedUnitCode": row.get("indicated_unit_code"),
        "contractPotentialBrl": potential,
    }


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
        **_qualification_payload(row),
        **attribution_payload_from_row(row),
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
            "pageUrl": row.get("page_url"),
            "referrer": row.get("referrer"),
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


def _parse_qualification_patch(
    body: dict[str, Any],
) -> tuple[dict[str, Any] | None, str | None]:
    """Returns (updates dict, error message). updates keys: has_demand, indicated_unit_code, contract_potential_brl."""
    updates: dict[str, Any] = {}
    if "hasDemand" in body or "has_demand" in body:
        raw = body.get("hasDemand", body.get("has_demand"))
        if raw is None:
            updates["has_demand"] = None
        elif isinstance(raw, bool):
            updates["has_demand"] = raw
        else:
            return None, "Valor inválido para demanda."

    if "indicatedUnitCode" in body or "indicated_unit_code" in body:
        raw = body.get("indicatedUnitCode", body.get("indicated_unit_code"))
        if raw is None or raw == "":
            updates["indicated_unit_code"] = None
        elif isinstance(raw, str):
            code = raw.strip()
            if len(code) > 80:
                return None, "Unidade indicada inválida."
            updates["indicated_unit_code"] = code
        else:
            return None, "Unidade indicada inválida."

    if "contractPotentialBrl" in body or "contract_potential_brl" in body:
        raw = body.get("contractPotentialBrl", body.get("contract_potential_brl"))
        if raw is None or raw == "":
            updates["contract_potential_brl"] = None
        else:
            try:
                amount = int(raw)
            except (TypeError, ValueError):
                return None, "Potencial de contratação inválido."
            if amount < 0 or amount > 200_000:
                return None, "Potencial deve estar entre 0 e 200.000."
            updates["contract_potential_brl"] = amount

    if not updates:
        return None, None
    return updates, None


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

    params, param_err = _parse_list_params(request)
    if param_err:
        return _json(400, {"success": False, "message": param_err})

    list_sql, list_args, count_sql, count_args = _build_list_filters(params)

    try:
        with db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(count_sql, tuple(count_args))
                count_row = cur.fetchone()
                total = int(count_row["total"]) if count_row else 0
                cur.execute(list_sql, tuple(list_args))
                rows = cur.fetchall()
    except Exception:
        logger.exception("Admin leads list failed")
        return _json(503, {"success": False, "message": "Não foi possível listar os leads."})

    try:
        leads_payload = [_lead_summary(r) for r in rows]
    except Exception:
        logger.exception("Admin leads serialization failed (rows=%s)", len(rows))
        return _json(503, {"success": False, "message": "Não foi possível listar os leads."})

    return _json(
        200,
        {
            "success": True,
            "leads": leads_payload,
            "total": total,
            "limit": params["limit"],
            "offset": params["offset"],
        },
    )


@router.patch("/api/admin/leads.php")
async def patch_lead(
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
    has_status = status is not None and status != ""
    if has_status and status not in PIPELINE_STATUSES:
        return _json(400, {"success": False, "message": "Status inválido."})

    qual_updates, qual_err = _parse_qualification_patch(body)
    if qual_err:
        return _json(400, {"success": False, "message": qual_err})

    if not has_status and not qual_updates:
        return _json(400, {"success": False, "message": "Nada para atualizar."})

    changed_at: Any = None
    status_unchanged = False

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

                if has_status:
                    if current["pipeline_status"] == status:
                        status_unchanged = True
                    else:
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
                            changed_row = cur.fetchone()
                        else:
                            cur.execute(
                                """
                                SELECT changed_at FROM bomfim_lead_status_history
                                WHERE lead_id = %s AND status = %s
                                ORDER BY id DESC LIMIT 1
                                """,
                                (lead_id, status),
                            )
                            changed_row = cur.fetchone()
                        changed_at = changed_row["changed_at"] if changed_row else None

                if qual_updates:
                    sets = []
                    params: list[Any] = []
                    for col, val in qual_updates.items():
                        sets.append(f"{col} = %s")
                        params.append(val)
                    params.append(lead_id)
                    cur.execute(
                        f"UPDATE bomfim_leads SET {', '.join(sets)} WHERE id = %s",
                        tuple(params),
                    )

                cur.execute(LEAD_DETAIL_SQL, (lead_id,))
                row = cur.fetchone()
                cur.execute(HISTORY_SQL, (lead_id,))
                history = cur.fetchall()
            conn.commit()
    except Exception:
        logger.exception("Admin lead update failed")
        return _json(503, {"success": False, "message": "Não foi possível atualizar o lead."})

    lead = _lead_detail(row, history)
    if changed_at is not None:
        lead["statusChangedAt"] = _iso(changed_at)
    payload: dict[str, Any] = {"success": True, "lead": lead}
    if has_status and status_unchanged and not qual_updates:
        payload["unchanged"] = True
    elif has_status and status_unchanged and qual_updates:
        payload["unchanged"] = True
    return _json(200, payload)