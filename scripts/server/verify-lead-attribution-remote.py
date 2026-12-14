#!/usr/bin/env python3
"""Smoke: colunas page_url/referrer e último lead (rodar no servidor com .env)."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))


def main() -> int:
    from backend.db import db_connection

    with db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SHOW COLUMNS FROM bomfim_leads")
            rows = cur.fetchall()
            if rows and isinstance(rows[0], dict):
                cols = {row.get("Field") or row.get("field") for row in rows}
            else:
                cols = {row[0] for row in rows}
            print("columns page_url/referrer", sorted(cols & {"page_url", "referrer"}))
            cur.execute(
                """
                SELECT id, page_path, page_url, referrer, utm, created_at
                FROM bomfim_leads ORDER BY id DESC LIMIT 3
                """
            )
            for row in cur.fetchall():
                print("lead", row["id"], row.get("page_path"), (row.get("page_url") or "")[:80], row.get("referrer"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())