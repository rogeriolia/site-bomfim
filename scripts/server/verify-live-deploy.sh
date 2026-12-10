#!/usr/bin/env bash
# Falha o deploy se a URL pública não servir o mesmo bundle que ~/htdocs/.../site-bomfim/index.html
set -euo pipefail
WEB="${BOMFIM_WEB_ROOT:-$HOME/htdocs/bomfim-v2.4lia.com.br/site-bomfim}"
PUBLIC_URL="${BOMFIM_PUBLIC_URL:-https://bomfim-v2.4lia.com.br/site-bomfim/}"

[[ -f "$WEB/index.html" ]] || { echo "ERRO: falta $WEB/index.html"; exit 1; }

LOCAL_JS=$(grep -oE 'index-[A-Za-z0-9_-]+\.js' "$WEB/index.html" | head -1)
LOCAL_CSS=$(grep -oE 'index-[A-Za-z0-9_-]+\.css' "$WEB/index.html" | head -1)
LOCAL_BUILD=$(grep -oE 'build: [0-9T:-]+' "$WEB/index.html" | head -1 || true)

REMOTE_HTML=$(curl -fsS -A 'bomfim-deploy-verify' -H 'Cache-Control: no-cache' "$PUBLIC_URL" || curl -fsS -A 'bomfim-deploy-verify' "${PUBLIC_URL}?_=$(date +%s)")
REMOTE_JS=$(echo "$REMOTE_HTML" | grep -oE 'index-[A-Za-z0-9_-]+\.js' | head -1)

echo "local js=$LOCAL_JS css=$LOCAL_CSS ${LOCAL_BUILD:-}"
echo "public js=$REMOTE_JS url=$PUBLIC_URL"

if [[ -z "$LOCAL_JS" || -z "$REMOTE_JS" ]]; then
  echo "ERRO: não foi possível ler hashes do index.html"
  exit 1
fi

if [[ "$LOCAL_JS" != "$REMOTE_JS" ]]; then
  echo "ERRO: público ($REMOTE_JS) ≠ disco ($LOCAL_JS) — tráfego não está na pasta do deploy ou há cache na borda."
  exit 1
fi

# Bundles antigos deixam visitantes presos em versões velhas se o index.html estiver em cache.
STALE=$(find "$WEB/assets" -maxdepth 1 -name 'index-*.js' ! -name "$LOCAL_JS" 2>/dev/null | wc -l)
if [[ "$STALE" -gt 0 ]]; then
  echo "ERRO: ainda existem $STALE index-*.js antigos em $WEB/assets (limpeza falhou)."
  find "$WEB/assets" -maxdepth 1 -name 'index-*.js' ! -name "$LOCAL_JS" 2>/dev/null || true
  exit 1
fi

# Carrossel/home novo — marcador no bundle atual.
if ! grep -q 'Pausar rotação' "$WEB/assets/$LOCAL_JS" 2>/dev/null; then
  echo "ERRO: bundle atual não contém o marcador do hero novo (deploy errado ou build antigo)."
  exit 1
fi

HTTP=$(curl -sS -o /dev/null -w '%{http_code}' -H 'Cache-Control: no-cache' "https://bomfim-v2.4lia.com.br/site-bomfim/assets/$LOCAL_JS")
[[ "$HTTP" == "200" ]] || { echo "ERRO: bundle público HTTP $HTTP"; exit 1; }

if ! grep -q 'bomfim:site-build' "$WEB/index.html"; then
  echo "ERRO: index.html sem script inline de invalidação de cache (bomfim:site-build)."
  exit 1
fi

INDEX_CC=$(curl -sS -D - -o /dev/null -H 'Cache-Control: no-cache' "$PUBLIC_URL" | tr -d '\r' | grep -i '^cache-control:' | head -1 || true)
echo "public index Cache-Control: ${INDEX_CC:-sem header}"
if [[ -n "$INDEX_CC" ]] && echo "$INDEX_CC" | grep -qi 'max-age=315360000'; then
  echo "AVISO: KingHost pode estar cacheando index.html na borda — aba normal pode precisar de Ctrl+Shift+R uma vez."
fi

HERO_SHA=$(sha256sum "$WEB/assets/visuals-2026/18-hero-corredor-cabine-branca.webp" 2>/dev/null | awk '{print $1}')
EXPECTED_HERO_SHA="${BOMFIM_EXPECTED_HERO18_SHA:-8e4d2f0756abf44eb8e51ceaff6a3d58e2ca0725b2a003682c25306512e49f66}"
if [[ -z "$HERO_SHA" || "$HERO_SHA" != "$EXPECTED_HERO_SHA" ]]; then
  echo "ERRO: 18-hero-corredor-cabine-branca.webp no disco ($HERO_SHA) ≠ esperado do ZIP ($EXPECTED_HERO_SHA)."
  exit 1
fi

HERO18_SHA=$(sha256sum "$WEB/assets/visuals-2026/18-hero-corredor-cabine-branca.webp" 2>/dev/null | awk '{print $1}')
for alias in 05-hero-corredores.webp 17-banner-cobertura.webp; do
  A_SHA=$(sha256sum "$WEB/assets/visuals-2026/$alias" 2>/dev/null | awk '{print $1}')
  if [[ -z "$A_SHA" || "$A_SHA" != "$HERO18_SHA" ]]; then
    echo "ERRO: $alias ($A_SHA) deve ser o mesmo arquivo que 18-hero ($HERO18_SHA)."
    exit 1
  fi
done

echo "ok: deploy verificado ($LOCAL_JS) + imagens ZIP (18-hero + aliases 05/17)"