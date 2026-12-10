#!/usr/bin/env bash
# Uma vez no servidor: systemd --user + linger + cron de vigilância (anti-502).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

bash "$ROOT/scripts/server/ensure-python-venv.sh"
bash "$ROOT/scripts/server/install-front-8090-user-service.sh"
bash "$ROOT/scripts/server/install-api-user-service.sh"
loginctl enable-linger "$(id -un)" 2>/dev/null || true

CRON_REBOOT="@reboot bash $ROOT/scripts/server/ensure-kinghost-services.sh"
CRON_WATCH="*/2 * * * * bash $ROOT/scripts/server/ensure-kinghost-services.sh"
( crontab -l 2>/dev/null | grep -v ensure-kinghost-services || true
  echo "$CRON_REBOOT"
  echo "$CRON_WATCH"
) | crontab -

bash "$ROOT/scripts/server/ensure-kinghost-services.sh"
echo "ok: serviços instalados; cron a cada 2 min + @reboot; linger=$(loginctl show-user \"$(id -un)\" -p Linger 2>/dev/null | cut -d= -f2)"