#!/usr/bin/env python3
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv

load_dotenv(ROOT / ".env")
from backend.db import db_connection

SQL = """
    SELECT l.id, l.name, l.test_mode, (%s OR NOT l.test_mode) AS visible
    FROM bomfim_leads l
    WHERE (%s OR NOT l.test_mode)
"""
from backend.routes.admin_leads import LEAD_LIST_SQL, _lead_summary

for param in (False, 0, True, 1):
    with db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(SQL, (param, param))
            print("param", param, "->", cur.fetchall())

with db_connection() as conn:
    with conn.cursor() as cur:
        cur.execute(LEAD_LIST_SQL, (False,))
        rows = cur.fetchall()
        print("LEAD_LIST_SQL count", len(rows))
        if rows:
            print(_lead_summary(rows[0]))