#!/usr/bin/env bash
# Venv KingHost sem python3-venv do sistema: venv --without-pip + get-pip.py
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VENV="$ROOT/.venv"
PY="${PY:-python3}"

if [[ -x "$VENV/bin/python" ]] && "$VENV/bin/python" -c "import fastapi" 2>/dev/null; then
  echo "ok: venv com fastapi"
  exit 0
fi

tmp=""
cleanup() { [[ -n "$tmp" && -d "$tmp" ]] && rm -rf "$tmp"; }
trap cleanup EXIT
tmp="$(mktemp -d)"
GET_PIP="$tmp/get-pip.py"
curl -fsSL https://bootstrap.pypa.io/get-pip.py -o "$GET_PIP"

if [[ -d "$VENV" ]]; then
  mv "$VENV" "${VENV}.bak.$(date +%s)" 2>/dev/null || rm -rf "$VENV"
fi

"$PY" -m venv "$VENV" --without-pip
"$VENV/bin/python" "$GET_PIP"
"$VENV/bin/pip" install -r "$ROOT/requirements.txt"
echo "ok: venv pronto em $VENV"