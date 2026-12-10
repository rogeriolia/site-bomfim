#!/usr/bin/env bash
# Remove chaves duplicadas no .env (mantém a última ocorrência — igual ao comportamento do dotenv).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${1:-$ROOT/.env}"
[[ -f "$ENV_FILE" ]] || exit 0
tmp="$(mktemp)"
tac "$ENV_FILE" | awk -F= '
  /^[[:space:]]*#/ { print; next }
  /^[[:space:]]*$/ { print; next }
  !($1 in seen) { seen[$1]=1; print; next }
  { next }
' | tac >"$tmp"
mv "$tmp" "$ENV_FILE"
echo "ok: .env sem chaves duplicadas (última linha de cada chave venceu)"