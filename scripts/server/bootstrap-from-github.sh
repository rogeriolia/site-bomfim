#!/usr/bin/env bash
# Instala ou atualiza o site em /opt/site-bomfim sem GitHub Actions.
# Use LF line endings only (pipe from Windows with Get-Content -Raw can inject CRLF).
set -euo pipefail

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  # shellcheck source=/dev/null
  . "$NVM_DIR/nvm.sh"
fi

if [[ -n "${BOMFIM_DEPLOY_ROOT:-}" ]]; then
  TARGET="$BOMFIM_DEPLOY_ROOT"
  SUDO=""
elif sudo -n true 2>/dev/null; then
  TARGET="/opt/site-bomfim"
  SUDO="sudo"
else
  TARGET="${HOME}/site-bomfim"
  SUDO=""
  echo "Aviso: sem sudo interativo; publicando em ${TARGET} (defina BOMFIM_DEPLOY_ROOT para outro caminho)." >&2
fi
REPO="https://github.com/rogeriolia/site-bomfim.git"
WORK="$(mktemp -d)"

cleanup() { rm -rf "$WORK"; }
trap cleanup EXIT

command -v git >/dev/null || { echo "apt install -y git" >&2; exit 1; }
command -v npm >/dev/null || { echo "Instale Node 20+ e npm" >&2; exit 1; }
command -v zip >/dev/null || { echo "apt install -y zip" >&2; exit 1; }

${SUDO} mkdir -p "$TARGET"
ENV_BACKUP=""
if [[ -f "$TARGET/.env" ]]; then
  ENV_BACKUP="$(mktemp)"
  cp "$TARGET/.env" "$ENV_BACKUP"
fi

git clone --depth 1 "$REPO" "$WORK"
cd "$WORK"
npm ci
npm run build

for item in dist backend run.py requirements.txt .htaccess deploy scripts api; do
  if [[ -e "$item" ]]; then
    ${SUDO} cp -a "$item" "$TARGET/"
  fi
done

if [[ -n "$ENV_BACKUP" ]]; then
  ${SUDO} cp "$ENV_BACKUP" "$TARGET/.env"
fi

chmod +x "$TARGET/scripts/server/"*.sh
cd "$TARGET"
bash scripts/server/post-deploy.sh || true

echo "Pronto em $TARGET:"
ls -la "$TARGET"