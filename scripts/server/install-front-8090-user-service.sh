#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
UNIT_SRC="$ROOT/deploy/systemd/bomfim-front-8090.user.service.example"
UNIT_DST="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/bomfim-front-8090.service"

[[ -f "$ROOT/scripts/server/kinghost-front-8090.py" ]] || { echo "missing kinghost-front-8090.py"; exit 1; }

PY="$ROOT/.venv/bin/python"
if [[ ! -x "$PY" ]]; then
  PY="$(command -v python3)"
fi

mkdir -p "$(dirname "$UNIT_DST")"
sed "s|@HOME@|$HOME|g" "$UNIT_SRC" >"$UNIT_DST"

systemctl --user daemon-reload
systemctl --user enable --now bomfim-front-8090
systemctl --user --no-pager status bomfim-front-8090 || true
echo "Teste: curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8090/site-bomfim/"