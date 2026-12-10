#!/usr/bin/env python3
"""Aplica colunas/status da migration 003 via BOMFIM_DATABASE_URL (KingHost MySQL)."""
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
            if not column_exists(cur, "has_demand"):
                try:
                    cur.execute(
                        """
                        ALTER TABLE bomfim_leads
                          ADD COLUMN has_demand TINYINT(1) NULL,
                          ADD COLUMN indicated_unit_code VARCHAR(80) NULL,
                          ADD COLUMN contract_potential_brl INT NULL
                        """
                    )
                    print("ok: colunas de qualificação criadas")
                except Exception as exc:
                    if "Duplicate column" not in str(exc) and getattr(exc, "args", (None,))[0] != 1060:
                        raise
                    print("ok: colunas já existem (corrida ou migração parcial)")
            else:
                print("ok: colunas já existem")

            for stmt in (
                "ALTER TABLE bomfim_leads DROP CHECK bomfim_leads_pipeline",
                "ALTER TABLE bomfim_lead_status_history DROP CHECK bomfim_lead_hist_status",
            ):
                try:
                    cur.execute(stmt)
                except Exception as exc:
                    if getattr(exc, "args", (None,))[0] not in (3940, 3821, 1091):
                        print(f"skip: {stmt} ({exc})")

            cur.execute(
                "UPDATE bomfim_leads SET pipeline_status = %s WHERE pipeline_status = %s",
                ("tentativa_contato", "contato_feito"),
            )
            cur.execute(
                """
                UPDATE bomfim_leads SET pipeline_status = %s
                WHERE pipeline_status IN (%s, %s)
                """,
                ("enviado_comercial", "reuniao_marcada", "cliente"),
            )
            cur.execute(
                "UPDATE bomfim_lead_status_history SET status = %s WHERE status = %s",
                ("tentativa_contato", "contato_feito"),
            )
            cur.execute(
                """
                UPDATE bomfim_lead_status_history SET status = %s
                WHERE status IN (%s, %s)
                """,
                ("enviado_comercial", "reuniao_marcada", "cliente"),
            )

            for stmt in (
                """
                ALTER TABLE bomfim_leads ADD CONSTRAINT bomfim_leads_pipeline
                  CHECK (pipeline_status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'))
                """,
                """
                ALTER TABLE bomfim_lead_status_history ADD CONSTRAINT bomfim_lead_hist_status
                  CHECK (status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'))
                """,
            ):
                try:
                    cur.execute(stmt)
                except Exception as exc:
                    if getattr(exc, "args", (None,))[0] not in (3822, 1061):
                        raise
        conn.commit()
    print("ok: migration 003 MySQL aplicada")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())