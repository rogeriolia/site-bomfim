#!/usr/bin/env bash
# Popula gerente/unidade (api/seed-unidades-gerentes-mysql.sql) se ainda vazio.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
SEED="$ROOT/api/seed-unidades-gerentes-mysql.sql"
[[ -f "$ENV_FILE" ]] && [[ -f "$SEED" ]] || exit 0

eval "$(python3 - "$ENV_FILE" <<'PY'
import re, sys, shlex
from pathlib import Path
from urllib.parse import unquote, urlparse
text = Path(sys.argv[1]).read_text(encoding="utf-8")
for key in ("BOMFIM_SITE_DATABASE_URL", "BOMFIM_DATABASE_URL"):
    m = re.search(rf"^{re.escape(key)}=(.*)$", text, re.M)
    if m:
        url = m.group(1).strip().replace("mysql+pymysql://", "mysql://", 1)
        if url.startswith("mysql"):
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
            break
PY
)"

[[ -n "${MYSQL_DATABASE:-}" ]] || { echo "skip: URL MySQL ausente no .env"; exit 0; }

cnt="$(MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" -Nse \
  "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$MYSQL_DATABASE' AND table_name='unidade'" 2>/dev/null || echo 0)"
if [[ "${cnt:-0}" == "0" ]]; then
  echo "skip: tabela unidade ausente (rode ensure-mysql-schema.sh)"
  exit 0
fi

n="$(MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" -Nse \
  "SELECT COUNT(*) FROM \`$MYSQL_DATABASE\`.unidade" 2>/dev/null || true)"
if [[ "${n:-0}" != "0" ]]; then
  echo "ok: seed skip ($n unidades já cadastradas)"
  exit 0
fi

MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" "$MYSQL_DATABASE" <"$SEED"
echo "ok: seed MySQL aplicado (unidades + gerentes)"