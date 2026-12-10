#!/usr/bin/env bash
# Espelho opcional (ex.: www.4lia.com.br/site-bomfim/) — defina BOMFIM_MIRROR_WEB_ROOT no .env local.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MIRROR="${BOMFIM_MIRROR_WEB_ROOT:?defina BOMFIM_MIRROR_WEB_ROOT}"
[[ -d "$ROOT/dist" ]] || { echo "missing dist/"; exit 1; }
mkdir -p "$MIRROR"
rsync -a --delete "$ROOT/dist/" "$MIRROR/"
if [[ -f "$ROOT/.htaccess" ]]; then
  cp -f "$ROOT/.htaccess" "$MIRROR/.htaccess"
elif [[ -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" ]]; then
  cp -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" "$MIRROR/.htaccess"
fi
echo "ok: espelho em $MIRROR"