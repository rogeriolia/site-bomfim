#!/usr/bin/env bash
# Aplica migrations opcionais em bomfim_analytics quando BOMFIM_DATABASE_URL está definido.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
MIG="$ROOT/api/migrations/002_lead_pipeline.sql"
if [[ ! -f "$ENV_FILE" ]] || [[ ! -f "$MIG" ]]; then
  exit 0
fi
line="$(grep -E '^BOMFIM_DATABASE_URL=' "$ENV_FILE" | head -1 || true)"
if [[ -z "$line" ]]; then
  echo "skip: BOMFIM_DATABASE_URL não definido"
  exit 0
fi
url="${line#BOMFIM_DATABASE_URL=}"
url="${url%\"}"
url="${url#\"}"
col="$(psql "$url" -tAc "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='bomfim_leads' AND column_name='pipeline_status'" 2>/dev/null || true)"
if [[ "$col" == "1" ]]; then
  echo "ok: lead pipeline já presente"
  exit 0
fi
if ! psql "$url" -tAc "SELECT to_regclass('public.bomfim_leads')" 2>/dev/null | grep -q bomfim_leads; then
  echo "skip: tabela bomfim_leads ausente (rode ensure-schema.sh)"
  exit 0
fi
psql "$url" -v ON_ERROR_STOP=1 -f "$MIG"
echo "ok: migration 002_lead_pipeline aplicada"