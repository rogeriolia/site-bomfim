#!/usr/bin/env python3
"""Aplica colunas da migration 004 (page_url, referrer) via BOMFIM_DATABASE_URL (KingHost MySQL)."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))


def column_exists(cur, name: str) -> bool:
    cur.execute(
        """
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'bomfim_leads' AND column_name = %s
        LIMIT 1
        """,
        (name,),
    )
    return cur.fetchone() is not None


def main() -> int:
    from backend.db import db_connection

    with db_connection() as conn:
        with conn.cursor() as cur:
            if not column_exists(cur, "page_url"):
                try:
                    cur.execute(
                        """
                        ALTER TABLE bomfim_leads
                          ADD COLUMN page_url TEXT NULL,
                          ADD COLUMN referrer TEXT NULL
                        """
                    )
                    print("ok: colunas page_url e referrer criadas")
                except Exception as exc:
                    if "Duplicate column" not in str(exc) and getattr(exc, "args", (None,))[0] != 1060:
                        raise
                    print("ok: colunas já existem (corrida ou migração parcial)")
            else:
                print("ok: colunas page_url/referrer já existem")
        conn.commit()
    print("ok: migration 004 MySQL aplicada")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())