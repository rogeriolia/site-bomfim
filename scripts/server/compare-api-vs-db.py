#!/usr/bin/env python3
"""On server: compare direct DB counts vs live HTTP admin API."""
from __future__ import annotations

import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from backend.db import db_connection

text = (ROOT / ".env").read_text(encoding="utf-8")
m = re.search(r"^BOMFIM_ADMIN_PASSWORD=(.*)$", text, re.M)
if not m:
    sys.exit("no password")
pw = m.group(1).strip().strip('"')

with db_connection() as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS n FROM bomfim_leads")
        all_n = cur.fetchone()["n"]
        cur.execute("SELECT COUNT(*) AS n FROM bomfim_leads WHERE NOT test_mode")
        live_n = cur.fetchone()["n"]

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5183/api/admin"
body = json.dumps({"password": pw}).encode()
req = urllib.request.Request(
    f"{base}/login.php",
    data=body,
    method="POST",
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req) as r:
    cookie = r.headers.get("Set-Cookie", "").split(";")[0]

def get(path: str) -> dict:
    req2 = urllib.request.Request(f"{base}/{path}", headers={"Cookie": cookie})
    with urllib.request.urlopen(req2) as r2:
        return json.loads(r2.read().decode())

status = get("status.php")
leads = get("leads.php")
print("direct_all", all_n, "direct_not_test", live_n)
print("http_status_count", status["databases"][0].get("recordCount"))
print("http_leads_total", leads.get("total"))