#!/usr/bin/env python3
"""Testa login admin (lê senha do .env no servidor). Uso: python3 scripts/server/test-admin-login-remote.py"""
import json
import re
import sys
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[2]
text = (root / ".env").read_text(encoding="utf-8")
m = re.search(r"^BOMFIM_ADMIN_PASSWORD=(.*)$", text, re.M)
if not m or not m.group(1).strip():
    print("BOMFIM_ADMIN_PASSWORD ausente", file=sys.stderr)
    sys.exit(1)
pw = m.group(1).strip().strip('"')
body = json.dumps({"password": pw}).encode()
req = urllib.request.Request(
    "http://127.0.0.1:8090/site-bomfim/api/admin/login.php",
    data=body,
    method="POST",
    headers={"Content-Type": "application/json"},
)
try:
    with urllib.request.urlopen(req) as r:
        cookie = r.headers.get("Set-Cookie", "")
        print("login:", r.status, "cookie_path_ok=", "Path=/site-bomfim" in cookie)
        req2 = urllib.request.Request(
            "http://127.0.0.1:8090/site-bomfim/api/admin/session.php",
            headers={"Cookie": cookie.split(";")[0]},
        )
        with urllib.request.urlopen(req2) as r2:
            print(r2.read().decode())
except urllib.error.HTTPError as e:
    print("login failed:", e.code, e.read().decode()[:200])
    sys.exit(1)