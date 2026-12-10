#!/usr/bin/env bash
# Copia dist/ + .htaccess para a pasta pública do domínio (subpasta site-bomfim).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WEB="${BOMFIM_WEB_ROOT:-$HOME/htdocs/bomfim-v2.4lia.com.br/site-bomfim}"

[[ -d "$ROOT/dist" ]] || { echo "missing dist/ — rode npm run build"; exit 1; }
mkdir -p "$WEB"
rsync -a --delete "$ROOT/dist/" "$WEB/"

# KingHost: rsync --delete às vezes deixa index-*.js antigos; visitante com HTML em cache carrega UI velha.
LOCAL_JS=$(grep -oE 'index-[A-Za-z0-9_-]+\.js' "$WEB/index.html" | head -1)
LOCAL_CSS=$(grep -oE 'index-[A-Za-z0-9_-]+\.css' "$WEB/index.html" | head -1)
if [[ -n "$LOCAL_JS" ]]; then
  find "$WEB/assets" -maxdepth 1 -name 'index-*.js' ! -name "$LOCAL_JS" -delete 2>/dev/null || true
fi
if [[ -n "$LOCAL_CSS" ]]; then
  find "$WEB/assets" -maxdepth 1 -name 'index-*.css' ! -name "$LOCAL_CSS" -delete 2>/dev/null || true
fi
if [[ -f "$ROOT/.htaccess" ]]; then
  cp -f "$ROOT/.htaccess" "$WEB/.htaccess"
elif [[ -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" ]]; then
  cp -f "$ROOT/deploy/kinghost/site-bomfim.htaccess" "$WEB/.htaccess"
fi
HTDOC_ROOT="$(dirname "$WEB")"
if [[ -f "$ROOT/deploy/kinghost/htdocs-root.htaccess" ]]; then
  cp -f "$ROOT/deploy/kinghost/htdocs-root.htaccess" "$HTDOC_ROOT/.htaccess"
  echo "ok: alias /assets em $HTDOC_ROOT/.htaccess"
fi
echo "ok: estáticos em $WEB"