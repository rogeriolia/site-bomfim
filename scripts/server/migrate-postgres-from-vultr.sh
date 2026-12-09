#!/usr/bin/env bash
# Copia os bancos site e bomfim_analytics do Vultr para o servidor atual (KingHost).
# Uso no KingHost (com SSH): bash scripts/server/migrate-postgres-from-vultr.sh
# Variáveis opcionais: VULTR_SSH=root@216.128.169.75 VULTR_SSH_KEY=~/.ssh/site_bomfim_deploy
set -euo pipefail

VULTR_SSH="${VULTR_SSH:-root@216.128.169.75}"
VULTR_KEY="${VULTR_SSH_KEY:-$HOME/.ssh/site_bomfim_deploy}"
SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=20)
[[ -f "$VULTR_KEY" ]] && SSH_OPTS+=(-i "$VULTR_KEY")

for db in site bomfim_analytics; do
  echo "=== dump $db from Vultr ==="
  ssh "${SSH_OPTS[@]}" "$VULTR_SSH" "sudo -u postgres pg_dump -Fc --no-owner --no-acl '$db'" >"/tmp/${db}.dump"
  echo "=== restore $db local ==="
  sudo -u postgres dropdb --if-exists "$db" 2>/dev/null || true
  sudo -u postgres createdb -O postgres -E UTF8 -T template0 "$db"
  sudo -u postgres pg_restore -d "$db" --no-owner --no-acl "/tmp/${db}.dump"
  rm -f "/tmp/${db}.dump"
  echo "ok: $db"
done

echo "Pronto. Rode: bash scripts/server/ensure-schema.sh && bash scripts/server/ensure-site-schema.sh"