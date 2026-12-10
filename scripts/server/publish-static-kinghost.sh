#!/usr/bin/env bash
# Copia dist/ + .htaccess para a pasta pública do domínio (subpasta site-bomfim).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WEB="${BOMFIM_WEB_ROOT:-$HOME/htdocs/bomfim-v2.4lia.com.br/site-bomfim}"

[[ -d "$ROOT/dist" ]] || { echo "missing dist/ — rode npm run build"; exit 1; }
mkdir -p "$WEB"
rsync -a --delete "$ROOT/dist/" "$WEB/"
if [[ -f "$ROOT/.htaccess" ]]; then
  cp -f "$ROOT/.htaccess" "$WEB/.htaccess"
elif [[ -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" ]]; then
  cp -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" "$WEB/.htaccess"
fi
echo "ok: estáticos em $WEB"