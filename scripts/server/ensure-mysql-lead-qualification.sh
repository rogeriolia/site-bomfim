#!/usr/bin/env bash
# Migration 003 (qualificação + novos status) em MySQL analytics.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
[[ -f "$ENV_FILE" ]] || exit 0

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

mysql_q() {
  MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" -Nse "$1" "$MYSQL_DATABASE"
}

has_col="$(mysql_q "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='$MYSQL_DATABASE' AND table_name='bomfim_leads' AND column_name='has_demand'" 2>/dev/null || echo 0)"
if [[ "$has_col" == "1" ]]; then
  echo "ok: qualificação de leads já presente"
else
  MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" "$MYSQL_DATABASE" <<'SQL'
ALTER TABLE bomfim_leads
  ADD COLUMN has_demand TINYINT(1) NULL,
  ADD COLUMN indicated_unit_code VARCHAR(80) NULL,
  ADD COLUMN contract_potential_brl INT NULL;
SQL
  echo "ok: colunas de qualificação adicionadas"
fi

MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" "$MYSQL_DATABASE" <<'SQL'
UPDATE bomfim_leads SET pipeline_status = 'tentativa_contato' WHERE pipeline_status = 'contato_feito';
UPDATE bomfim_leads SET pipeline_status = 'enviado_comercial' WHERE pipeline_status IN ('reuniao_marcada', 'cliente');
UPDATE bomfim_lead_status_history SET status = 'tentativa_contato' WHERE status = 'contato_feito';
UPDATE bomfim_lead_status_history SET status = 'enviado_comercial' WHERE status IN ('reuniao_marcada', 'cliente');
SQL

# Ajusta CHECK do pipeline (MySQL 8.0.16+)
MYSQL_PWD="$MYSQL_PASSWORD" mysql -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" "$MYSQL_DATABASE" 2>/dev/null <<'SQL' || true
ALTER TABLE bomfim_leads DROP CHECK bomfim_leads_pipeline;
ALTER TABLE bomfim_leads ADD CONSTRAINT bomfim_leads_pipeline CHECK (pipeline_status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'));
ALTER TABLE bomfim_lead_status_history DROP CHECK bomfim_lead_hist_status;
ALTER TABLE bomfim_lead_status_history ADD CONSTRAINT bomfim_lead_hist_status CHECK (status IN ('novo', 'tentativa_contato', 'enviado_comercial', 'nao_qualificado'));
SQL

echo "ok: migration MySQL lead qualification aplicada"