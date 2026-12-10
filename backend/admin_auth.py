from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any

from fastapi import HTTPException, Request

from backend.config import get_settings

SESSION_COOKIE = "bomfim_site_admin"
SESSION_TTL_SECONDS = 60 * 60 * 12


def _secret() -> str:
    settings = get_settings()
    if settings.bomfim_admin_secret:
        return settings.bomfim_admin_secret
    if settings.bomfim_admin_password:
        return hashlib.sha256(f"bomfim-admin:{settings.bomfim_admin_password}".encode()).hexdigest()
    return ""


def admin_enabled() -> bool:
    settings = get_settings()
    return bool(settings.bomfim_admin_password)


def verify_admin_password(password: str) -> bool:
    settings = get_settings()
    expected = settings.bomfim_admin_password
    if not expected:
        return False
    return secrets.compare_digest(password, expected)


def _sign_payload(payload: dict[str, Any]) -> str:
    secret = _secret()
    if not secret:
        raise RuntimeError("Admin secret not configured")
    body = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).decode()
    sig = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    return f"{body}.{sig}"


def issue_session_token() -> str:
    payload = {"exp": int(time.time()) + SESSION_TTL_SECONDS, "v": 1}
    return _sign_payload(payload)


def verify_session_token(token: str | None) -> bool:
    if not token or "." not in token:
        return False
    body, sig = token.rsplit(".", 1)
    secret = _secret()
    if not secret:
        return False
    expected = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    if not secrets.compare_digest(expected, sig):
        return False
    try:
        payload = json.loads(base64.urlsafe_b64decode(body + "=="))
    except (json.JSONDecodeError, ValueError):
        return False
    exp = payload.get("exp")
    return isinstance(exp, int) and exp > int(time.time())


def require_admin(request: Request) -> None:
    if not admin_enabled():
        raise HTTPException(status_code=503, detail="Admin não configurado.")
    token = request.cookies.get(SESSION_COOKIE)
    if not verify_session_token(token):
        raise HTTPException(status_code=401, detail="Não autenticado.")


def cookie_secure(request: Request) -> bool:
    forwarded = request.headers.get("x-forwarded-proto", "")
    if forwarded:
        return forwarded.split(",")[0].strip() == "https"
    return request.url.scheme == "https"


def admin_cookie_path() -> str:
    import os

    path = os.getenv("BOMFIM_ADMIN_COOKIE_PATH", "/site-bomfim/").strip()
    if not path.startswith("/"):
        path = f"/{path}"
    if not path.endswith("/"):
        path = f"{path}/"
    return path