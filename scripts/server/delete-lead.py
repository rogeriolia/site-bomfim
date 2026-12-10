#!/usr/bin/env python3
"""Remove um lead pelo id (histórico em bomfim_lead_status_history cai em cascata)."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from backend.db import db_connection


def main() -> int:
    if len(sys.argv) != 2:
        print("Uso: delete-lead.py <id>", file=sys.stderr)
        return 2
    try:
        lead_id = int(sys.argv[1])
    except ValueError:
        print("ID inválido", file=sys.stderr)
        return 2

    with db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, name, company, pipeline_status FROM bomfim_leads WHERE id = %s",
                (lead_id,),
            )
            row = cur.fetchone()
            if not row:
                print(f"Lead {lead_id} não encontrado.")
                return 1
            cur.execute("DELETE FROM bomfim_leads WHERE id = %s", (lead_id,))
        conn.commit()

    print(f"Removido: id={row['id']} {row['name']} · {row['company']} ({row['pipeline_status']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())