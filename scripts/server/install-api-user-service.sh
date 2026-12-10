#!/usr/bin/env bash
# Instala e inicia bomfim-site-api no systemd --user (KingHost, usuário bomfim).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
UNIT_SRC="$ROOT/deploy/systemd/bomfim-site-api.user.service.example"
UNIT_DST="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/bomfim-site-api.service"

[[ -f "$UNIT_SRC" ]] || { echo "missing $UNIT_SRC"; exit 1; }
[[ -x "$ROOT/.venv/bin/python" ]] || { echo "rode venv + pip install primeiro (deploy-kinghost ou manual)"; exit 1; }

mkdir -p "$(dirname "$UNIT_DST")"
sed "s|@HOME@|$HOME|g" "$UNIT_SRC" >"$UNIT_DST"
systemctl --user daemon-reload
systemctl --user enable --now bomfim-site-api
systemctl --user --no-pager status bomfim-site-api || true
echo "ok: API em http://127.0.0.1:5183 (teste: curl -sS http://127.0.0.1:5183/api/unidades.php | head)"