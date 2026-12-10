#!/usr/bin/env bash
# Onde o domínio realmente lê os arquivos (comparar com ~/htdocs/.../site-bomfim/).
set -euo pipefail
WEB="${BOMFIM_WEB_ROOT:-$HOME/htdocs/bomfim-v2.4lia.com.br/site-bomfim}"
echo "WEB_ROOT=$WEB"
echo "--- on disk ---"
grep -oE 'index-[A-Za-z0-9_-]+\.js' "$WEB/index.html" | head -1 || true
grep -oE 'build: [^<]+' "$WEB/index.html" | head -1 || true
ls -la "$WEB/index.html" 2>/dev/null || echo "missing index"
echo "--- :8090 ---"
curl -sS "http://127.0.0.1:8090/site-bomfim/" | grep -oE 'index-[A-Za-z0-9_-]+\.js' | head -1 || echo "8090_fail"
echo "--- /opt/site-bomfim/dist ---"
if [[ -f /opt/site-bomfim/dist/index.html ]]; then
  grep -oE 'index-[A-Za-z0-9_-]+\.js' /opt/site-bomfim/dist/index.html | head -1
  ls -la /opt/site-bomfim/dist/index.html
else
  echo "no /opt/site-bomfim/dist/index.html"
fi
echo "--- systemd ---"
systemctl --user is-active bomfim-front-8090.service 2>&1 || true
systemctl --user is-active bomfim-site-api.service 2>&1 || true
echo "--- nginx (if readable) ---"
for f in /etc/nginx/sites-enabled/bomfim-v2.4lia.com.br /etc/nginx/conf.d/bomfim*.conf; do
  [[ -f "$f" ]] && echo "file=$f" && grep -E 'root |alias |proxy_pass|8090' "$f" 2>/dev/null || true
done
echo "--- public curl (from server) ---"
curl -sS -A 'bomfim-deploy-check' "https://bomfim-v2.4lia.com.br/site-bomfim/" | grep -oE 'index-[A-Za-z0-9_-]+\.js' | head -1 || echo "public_https_fail"