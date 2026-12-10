#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from fastapi.testclient import TestClient
from backend.app import app

text = (ROOT / ".env").read_text(encoding="utf-8")
m = re.search(r"^BOMFIM_ADMIN_PASSWORD=(.*)$", text, re.M)
pw = m.group(1).strip().strip('"')

client = TestClient(app)
login = client.post("/api/admin/login.php", json={"password": pw})
print("login", login.status_code, login.headers.get("set-cookie", "")[:60])
leads = client.get("/api/admin/leads.php")
print("leads", leads.status_code, leads.text[:400])