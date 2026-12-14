#!/usr/bin/env bash
# Aplica migrations opcionais em bomfim_analytics quando BOMFIM_DATABASE_URL está definido.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
MIG002="$ROOT/api/migrations/002_lead_pipeline.sql"
MIG003="$ROOT/api/migrations/003_lead_qualification.sql"
MIG004="$ROOT/api/migrations/004_lead_attribution.sql"
if [[ ! -f "$ENV_FILE" ]]; then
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
if ! psql "$url" -tAc "SELECT to_regclass('public.bomfim_leads')" 2>/dev/null | grep -q bomfim_leads; then
  echo "skip: tabela bomfim_leads ausente (rode ensure-schema.sh)"
  exit 0
fi

col_pipeline="$(psql "$url" -tAc "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='bomfim_leads' AND column_name='pipeline_status'" 2>/dev/null || true)"
if [[ "$col_pipeline" != "1" ]] && [[ -f "$MIG002" ]]; then
  psql "$url" -v ON_ERROR_STOP=1 -f "$MIG002"
  echo "ok: migration 002_lead_pipeline aplicada"
else
  echo "ok: lead pipeline já presente"
fi

col_qual="$(psql "$url" -tAc "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='bomfim_leads' AND column_name='has_demand'" 2>/dev/null || true)"
if [[ "$col_qual" != "1" ]] && [[ -f "$MIG003" ]]; then
  psql "$url" -v ON_ERROR_STOP=1 -f "$MIG003"
  echo "ok: migration 003_lead_qualification aplicada"
  exit 0
fi

# Reaplica 003 se ainda houver status legado (CHECK antigo ou dados não migrados)
legacy="$(psql "$url" -tAc "SELECT 1 FROM bomfim_leads WHERE pipeline_status IN ('contato_feito','reuniao_marcada','cliente') LIMIT 1" 2>/dev/null || true)"
if [[ "$legacy" == "1" ]] && [[ -f "$MIG003" ]]; then
  psql "$url" -v ON_ERROR_STOP=1 -f "$MIG003"
  echo "ok: migration 003_lead_qualification reaplicada (status legado)"
else
  echo "ok: lead qualification já presente"
fi

col_attr="$(psql "$url" -tAc "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='bomfim_leads' AND column_name='page_url'" 2>/dev/null || true)"
if [[ "$col_attr" != "1" ]] && [[ -f "$MIG004" ]]; then
  psql "$url" -v ON_ERROR_STOP=1 -f "$MIG004"
  echo "ok: migration 004_lead_attribution aplicada"
else
  echo "ok: lead attribution (page_url) já presente"
fi