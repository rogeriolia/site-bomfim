#!/usr/bin/env python3
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from backend.db import db_connection

with db_connection() as conn:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, kind, name, company, page_path, pipeline_status, test_mode, created_at "
            "FROM bomfim_leads ORDER BY id DESC LIMIT 10"
        )
        for row in cur.fetchall():
            print(row)