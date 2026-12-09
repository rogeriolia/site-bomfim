#!/usr/bin/env bash
# Rode no KingHost (como root) na primeira vez: bash kinghost-first-boot.sh
# Cria /opt/site-bomfim/.env mínimo se não existir; não sobrescreve segredos.
set -euo pipefail
TARGET="/opt/site-bomfim"
mkdir -p "$TARGET"
if [[ ! -f "$TARGET/.env" ]]; then
  cat >"$TARGET/.env" <<'EOF'
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=site
DB_USER=postgres
DB_PASSWORD=ALTERE_AQUI
BOMFIM_SKIP_SSH_TUNNEL=1
BOMFIM_SITE_ORIGIN=https://bomfim-v2.4lia.com.br
BOMFIM_API_PORT=5183
BOMFIM_ADMIN_PASSWORD=ALTERE_AQUI
EOF
  chmod 600 "$TARGET/.env"
  echo "Criado $TARGET/.env — edite DB_PASSWORD e BOMFIM_ADMIN_PASSWORD"
else
  echo "ok: $TARGET/.env já existe"
fi
if command -v certbot >/dev/null 2>&1 && [[ ! -f /etc/letsencrypt/live/bomfim-v2.4lia.com.br/fullchain.pem ]]; then
  echo "Próximo: certbot certonly --nginx -d bomfim-v2.4lia.com.br (DNS A → este servidor, sem proxy CF)"
fi