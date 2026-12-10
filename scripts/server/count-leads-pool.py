#!/usr/bin/env python3
from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv
load_dotenv(ROOT / ".env")
from backend.db import get_pool
with get_pool().connection() as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS c FROM bomfim_leads")
        print("pool count", cur.fetchone())
from backend.routes.admin_leads import LEAD_LIST_SQL
with get_pool().connection() as conn:
    with conn.cursor() as cur:
        cur.execute(LEAD_LIST_SQL, (False,))
        rows = cur.fetchall()
        print("LEAD_LIST via pool", len(rows))