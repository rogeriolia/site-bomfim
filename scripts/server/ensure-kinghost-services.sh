#!/usr/bin/env bash
# Mantém front :8090 e API :5183 no ar (cron @reboot e a cada 2 min).
set -u
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LOG="${BOMFIM_SERVICES_LOG:-$HOME/logs/services-watch.log}"
mkdir -p "$(dirname "$LOG")"

log() { echo "$(date -Iseconds) $*" >>"$LOG"; }

_http_ok() {
  local url="$1"
  curl -sf -o /dev/null --max-time 5 "$url" 2>/dev/null
}

enable_linger() {
  loginctl enable-linger "$(id -un)" 2>/dev/null || true
}

restart_unit() {
  local unit="$1"
  log "restart $unit"
  systemctl --user restart "$unit" 2>>"$LOG" || true
}

start_units() {
  systemctl --user enable bomfim-front-8090.service bomfim-site-api.service 2>>"$LOG" || true
  systemctl --user start bomfim-front-8090.service bomfim-site-api.service 2>>"$LOG" || true
}

enable_linger
start_units

if ! systemctl --user is-active bomfim-site-api.service >/dev/null 2>&1; then
  log "api unit inactive"
  restart_unit bomfim-site-api.service
fi

if ! systemctl --user is-active bomfim-front-8090.service >/dev/null 2>&1; then
  log "front unit inactive"
  restart_unit bomfim-front-8090.service
fi

if ! _http_ok "http://127.0.0.1:5183/api/unidades.php"; then
  log "health api:5183 fail"
  restart_unit bomfim-site-api.service
fi

if ! _http_ok "http://127.0.0.1:8090/site-bomfim/"; then
  log "health front:8090 fail"
  restart_unit bomfim-front-8090.service
  sleep 2
  if ! _http_ok "http://127.0.0.1:8090/site-bomfim/"; then
    restart_unit bomfim-site-api.service
  fi
fi

if _http_ok "http://127.0.0.1:8090/site-bomfim/"; then
  exit 0
fi
log "still unhealthy after restart"
exit 1