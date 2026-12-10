#!/usr/bin/env python3
"""Compare lead counts: raw table vs admin list filter (same DB as scripts)."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from backend.config import get_settings
from backend.db import analytics_dialect, db_connection

settings = get_settings()
print("dialect:", analytics_dialect())
print("url_host:", settings.bomfim_database_url.split("@")[-1][:80])

admin_where = "(%s OR NOT l.test_mode)"
with db_connection() as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS total FROM bomfim_leads")
        print("all_rows:", cur.fetchone()["total"])
        cur.execute(
            f"SELECT COUNT(*) AS total FROM bomfim_leads l WHERE {admin_where}",
            (False,),
        )
        print("admin_filter:", cur.fetchone()["total"])