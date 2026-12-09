#!/usr/bin/env bash
# Aplica o vhost bomfim-v2 se LetsEncrypt e nginx existirem (idempotente).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/deploy/nginx/bomfim-v2.4lia.com.br.conf.example"
DEST="/etc/nginx/sites-available/bomfim-v2.4lia.com.br"
ENABLED="/etc/nginx/sites-enabled/bomfim-v2.4lia.com.br"
LE="/etc/letsencrypt/live/bomfim-v2.4lia.com.br/fullchain.pem"

[[ -f "$SRC" ]] || exit 0
command -v nginx >/dev/null 2>&1 || exit 0
[[ -f "$LE" ]] || exit 0

run_privileged() {
  if [[ "$(id -u)" -eq 0 ]]; then "$@"
  elif command -v sudo >/dev/null 2>&1; then sudo "$@"
  else return 1; fi
}

if ! grep -q '@site_bomfim_spa' "$DEST" 2>/dev/null; then
  run_privileged cp -a "$DEST" "${DEST}.bak.$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
fi
run_privileged cp "$SRC" "$DEST"
run_privileged ln -sf "$DEST" "$ENABLED" 2>/dev/null || true
run_privileged nginx -t
run_privileged systemctl reload nginx
echo "ok: nginx bomfim-v2.4lia.com.br"