from __future__ import annotations

import logging
import re
from typing import Any

from email_validator import EmailNotValidError, validate_email
from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from backend.admin_auth import (
    SESSION_COOKIE,
    SESSION_TTL_SECONDS,
    admin_enabled,
    cookie_secure,
    issue_session_token,
    require_admin,
    verify_admin_password,
    verify_session_token,
)
from backend.db_site import site_db_connection
from backend.validators import clean_value

logger = logging.getLogger(__name__)

router = APIRouter()

UF_RE = re.compile(r"^[A-Z]{2}$")


def _json(status: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=data,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def _parse_email(value: str) -> str | None:
    if not value:
        return None
    try:
        return validate_email(value, check_deliverability=False).normalized
    except EmailNotValidError:
        return None


def _gerente_row(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["nome"],
        "email": row["email"],
        "phone": row["telefone"],
        "title": row["cargo"],
        "active": row["ativo"],
        "unitsCount": row.get("units_count", 0),
    }


def _unidade_row(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "code": row["codigo"],
        "name": row["nome"],
        "state": row["estado"],
        "uf": row["uf"],
        "address": row["endereco"],
        "phone": row["telefone"],
        "image": row["imagem"],
        "hub": row["hub"],
        "order": row["ordem"],
        "active": row["ativo"],
        "managerId": row["gerente_id"],
        "managerName": row.get("gerente_nome"),
    }


@router.get("/api/admin/session.php")
def admin_session(request: Request) -> JSONResponse:
    if not admin_enabled():
        return _json(200, {"success": True, "enabled": False, "authenticated": False})
    return _json(
        200,
        {
            "success": True,
            "enabled": True,
            "authenticated": verify_session_token(request.cookies.get(SESSION_COOKIE)),
        },
    )


@router.post("/api/admin/login.php")
async def admin_login(request: Request) -> JSONResponse:
    if not admin_enabled():
        return _json(503, {"success": False, "message": "Admin não configurado no servidor."})
    try:
        body = await request.json()
    except Exception:
        return _json(400, {"success": False, "message": "Corpo inválido."})
    password = clean_value(body.get("password"), 200)
    if not verify_admin_password(password):
        return _json(401, {"success": False, "message": "Senha incorreta."})
    token = issue_session_token()
    response = _json(200, {"success": True})
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        secure=cookie_secure(request),
        samesite="lax",
        max_age=SESSION_TTL_SECONDS,
        path="/",
    )
    return response


@router.post("/api/admin/logout.php")
def admin_logout(request: Request) -> JSONResponse:
    response = _json(200, {"success": True})
    response.delete_cookie(SESSION_COOKIE, path="/")
    return response


@router.get("/api/admin/gerentes.php")
def list_gerentes(_: None = Depends(require_admin)) -> JSONResponse:
    sql = """
        SELECT g.*, count(u.id)::int AS units_count
        FROM gerente g
        LEFT JOIN unidade u ON u.gerente_id = g.id
        GROUP BY g.id
        ORDER BY g.nome
    """
    try:
        with site_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(sql)
                rows = cur.fetchall()
    except Exception:
        logger.exception("admin list gerentes")
        return _json(503, {"success": False, "message": "Banco indisponível."})
    return _json(200, {"success": True, "managers": [_gerente_row(r) for r in rows]})


@router.post("/api/admin/gerentes.php")
async def create_gerente(request: Request, _: None = Depends(require_admin)) -> JSONResponse:
    try:
        body = await request.json()
    except Exception:
        return _json(400, {"success": False, "message": "Corpo inválido."})
    nome = clean_value(body.get("name"), 120)
    if not nome:
        return _json(400, {"success": False, "message": "Informe o nome do gerente."})
    email = _parse_email(clean_value(body.get("email"), 190))
    if body.get("email") and not email:
        return _json(400, {"success": False, "message": "E-mail inválido."})
    cargo = clean_value(body.get("title"), 120) or "Gerência da unidade"
    telefone = clean_value(body.get("phone"), 40) or None
    ativo = body.get("active") is not False
    try:
        with site_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO gerente (nome, email, telefone, cargo, ativo)
                    VALUES (%s, %s, %s, %s, %s)
                    RETURNING id
                    """,
                    (nome, email, telefone, cargo, ativo),
                )
                new_id = cur.fetchone()["id"]
            conn.commit()
    except Exception as exc:
        logger.exception("admin create gerente")
        if "gerente_email_ativo_lower_idx" in str(exc):
            return _json(409, {"success": False, "message": "Já existe gerente ativo com este e-mail."})
        return _json(503, {"success": False, "message": "Não foi possível salvar."})
    return _json(200, {"success": True, "id": new_id})


@router.put("/api/admin/gerentes.php")
async def update_gerente(request: Request, _: None = Depends(require_admin)) -> JSONResponse:
    try:
        body = await request.json()
    except Exception:
        return _json(400, {"success": False, "message": "Corpo inválido."})
    try:
        gerente_id = int(body.get("id"))
    except (TypeError, ValueError):
        return _json(400, {"success": False, "message": "ID inválido."})
    nome = clean_value(body.get("name"), 120)
    if not nome:
        return _json(400, {"success": False, "message": "Informe o nome."})
    email = _parse_email(clean_value(body.get("email"), 190))
    if body.get("email") and not email:
        return _json(400, {"success": False, "message": "E-mail inválido."})
    cargo = clean_value(body.get("title"), 120) or "Gerência da unidade"
    telefone = clean_value(body.get("phone"), 40) or None
    ativo = bool(body.get("active", True))
    try:
        with site_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE gerente
                    SET nome = %s, email = %s, telefone = %s, cargo = %s, ativo = %s
                    WHERE id = %s
                    RETURNING id
                    """,
                    (nome, email, telefone, cargo, ativo, gerente_id),
                )
                if not cur.fetchone():
                    return _json(404, {"success": False, "message": "Gerente não encontrado."})
            conn.commit()
    except Exception as exc:
        logger.exception("admin update gerente")
        if "gerente_email_ativo_lower_idx" in str(exc):
            return _json(409, {"success": False, "message": "Já existe gerente ativo com este e-mail."})
        return _json(503, {"success": False, "message": "Não foi possível salvar."})
    return _json(200, {"success": True})


@router.get("/api/admin/unidades.php")
def list_unidades_admin(_: None = Depends(require_admin)) -> JSONResponse:
    sql = """
        SELECT u.*, g.nome AS gerente_nome
        FROM unidade u
        JOIN gerente g ON g.id = u.gerente_id
        ORDER BY u.ordem, u.nome
    """
    try:
        with site_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(sql)
                rows = cur.fetchall()
    except Exception:
        logger.exception("admin list unidades")
        return _json(503, {"success": False, "message": "Banco indisponível."})
    return _json(200, {"success": True, "units": [_unidade_row(r) for r in rows]})


@router.put("/api/admin/unidades.php")
async def update_unidade(request: Request, _: None = Depends(require_admin)) -> JSONResponse:
    try:
        body = await request.json()
    except Exception:
        return _json(400, {"success": False, "message": "Corpo inválido."})
    try:
        unidade_id = int(body.get("id"))
    except (TypeError, ValueError):
        return _json(400, {"success": False, "message": "ID inválido."})
    codigo = clean_value(body.get("code"), 80)
    nome = clean_value(body.get("name"), 120)
    estado = clean_value(body.get("state"), 80)
    uf = clean_value(body.get("uf"), 2).upper()
    endereco = clean_value(body.get("address"), 500)
    telefone = clean_value(body.get("phone"), 40)
    imagem = clean_value(body.get("image"), 120)
    hub = clean_value(body.get("hub"), 120) or None
    try:
        ordem = int(body.get("order", 0))
    except (TypeError, ValueError):
        ordem = 0
    ativo = bool(body.get("active", True))
    try:
        gerente_id = int(body.get("managerId"))
    except (TypeError, ValueError):
        return _json(400, {"success": False, "message": "Gerente inválido."})
    if not all([codigo, nome, estado, uf, endereco, telefone, imagem]):
        return _json(400, {"success": False, "message": "Preencha os campos obrigatórios."})
    if not UF_RE.match(uf):
        return _json(400, {"success": False, "message": "UF inválida."})
    try:
        with site_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 FROM gerente WHERE id = %s", (gerente_id,))
                if not cur.fetchone():
                    return _json(400, {"success": False, "message": "Gerente não encontrado."})
                cur.execute(
                    """
                    UPDATE unidade
                    SET codigo = %s, nome = %s, estado = %s, uf = %s, endereco = %s,
                        telefone = %s, imagem = %s, hub = %s, ordem = %s, ativo = %s, gerente_id = %s
                    WHERE id = %s
                    RETURNING id
                    """,
                    (
                        codigo,
                        nome,
                        estado,
                        uf,
                        endereco,
                        telefone,
                        imagem,
                        hub,
                        ordem,
                        ativo,
                        gerente_id,
                        unidade_id,
                    ),
                )
                if not cur.fetchone():
                    return _json(404, {"success": False, "message": "Unidade não encontrada."})
            conn.commit()
    except Exception as exc:
        logger.exception("admin update unidade")
        if "unidade_codigo_key" in str(exc):
            return _json(409, {"success": False, "message": "Código de unidade já existe."})
        return _json(503, {"success": False, "message": "Não foi possível salvar."})
    return _json(200, {"success": True})