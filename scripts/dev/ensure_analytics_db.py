#!/usr/bin/env python3
"""Cria bomfim_analytics (se faltar) e aplica schema + migration pipeline."""

from __future__ import annotations

import sys
from pathlib import Path
from urllib.parse import urlparse, urlunparse

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

load_dotenv(ROOT / ".env")
load_dotenv(ROOT / ".env.bomfim")

import os

import psycopg

ANALYTICS_DB = "bomfim_analytics"


def _admin_url(database: str) -> str:
    base = os.environ.get("BOMFIM_DATABASE_URL") or os.environ.get("BOMFIM_SITE_DATABASE_URL", "")
    if not base:
        raise SystemExit("Defina BOMFIM_DATABASE_URL ou BOMFIM_SITE_DATABASE_URL no .env")
    parts = urlparse(base)
    return urlunparse(parts._replace(path=f"/{database}"))


def main() -> None:
    admin = _admin_url("postgres")
    print(f"Connecting to {admin.split('@')[-1]} …", flush=True)
    with psycopg.connect(admin, autocommit=True, connect_timeout=15) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (ANALYTICS_DB,))
            if not cur.fetchone():
                cur.execute(f'CREATE DATABASE "{ANALYTICS_DB}"')
                print(f"Created database {ANALYTICS_DB}")
            else:
                print(f"Database {ANALYTICS_DB} already exists")

    target = _admin_url(ANALYTICS_DB)
    schema = (ROOT / "api" / "schema.sql").read_text(encoding="utf-8")
    migration = (ROOT / "api" / "migrations" / "002_lead_pipeline.sql").read_text(encoding="utf-8")

    with psycopg.connect(target, autocommit=True, connect_timeout=15) as conn:
        with conn.cursor() as cur:
            cur.execute(schema)
            print("Applied api/schema.sql")
            cur.execute(migration)
            print("Applied api/migrations/002_lead_pipeline.sql")

    print("OK — bomfim_analytics pronto para leads.")


if __name__ == "__main__":
    main()