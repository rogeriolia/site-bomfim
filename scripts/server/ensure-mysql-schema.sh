#!/usr/bin/env bash
# Aplica api/schema-mysql.sql quando BOMFIM_DATABASE_URL é MySQL.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
SCHEMA="$ROOT/api/schema-mysql.sql"
[[ -f "$ENV_FILE" ]] && [[ -f "$SCHEMA" ]] || exit 0

eval "$(python3 - "$ENV_FILE" <<'PY'
import re, sys, shlex
from pathlib import Path
from urllib.parse import unquote, urlparse
text = Path(sys.argv[1]).read_text(encoding="utf-8")
m = re.search(r"^BOMFIM_DATABASE_URL=(.*)$", text, re.M)
if not m:
    sys.exit(0)
url = m.group(1).strip().replace("mysql+pymysql://", "mysql://", 1)
if not url.startswith("mysql"):
    sys.exit(0)
p = urlparse(url)
db = p.path.lstrip("/").split("?")[0]
print(
    "export MYSQL_HOST=" + shlex.quote(p.hostname or "127.0.0.1"),
    "MYSQL_PORT=" + shlex.quote(str(p.port or 3306)),
    "MYSQL_USER=" + shlex.quote(unquote(p.username or "")),
    "MYSQL_PASSWORD=" + shlex.quote(unquote(p.password or "")),
    "MYSQL_DATABASE=" + shlex.quote(db),
    sep="\n",
)
PY
)"

[[ -n "${MYSQL_DATABASE:-}" ]] || exit 0
tbl="$(MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" -Nse \
  "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$MYSQL_DATABASE' AND table_name='bomfim_leads'" 2>/dev/null || true)"
if [[ "${tbl:-0}" != "0" ]]; then
  echo "ok: schema MySQL já presente (bomfim_leads)"
  exit 0
fi
MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" "$MYSQL_DATABASE" <"$SCHEMA"
echo "ok: schema-mysql aplicado"
bash "$(dirname "$0")/ensure-mysql-seed.sh"