# Espelho `www.4lia.com.br/site-bomfim/`

O deploy `npm run deploy:kinghost` publica em **https://bomfim-v2.4lia.com.br/site-bomfim/** (conta SSH `bomfim` na VPS).

O domínio **https://www.4lia.com.br/site-bomfim/** fica na **conta KingHost da 4lia** (atrás do Cloudflare) e **não** é atualizado automaticamente. Sintoma típico: aba normal no `www` com caminhões/cabines antigas; aba anônima em `bomfim-v2` correto.

## Opção A — Redirect no Cloudflare (recomendado)

1. Cloudflare → domínio `4lia.com.br` → **Rules** → **Redirect Rules**
2. Criar regra:
   - **When:** hostname equals `www.4lia.com.br` AND URI Path starts with `/site-bomfim`
   - **Then:** dynamic redirect to `https://bomfim-v2.4lia.com.br${uri.path}${uri.query}`
   - Status **302**

## Opção B — Deploy do `dist/` no espelho

No `.env` local:

```env
BOMFIM_WWW_SSH_TUNNEL=usuario@host-ssh-kinghost-4lia
BOMFIM_WWW_SSH_PASSWORD=...
BOMFIM_WWW_WEB_ROOT=~/htdocs/.../site-bomfim
```

Depois:

```bash
npm run build
npm run deploy:www-4lia
```

O script `scripts/local/verify-www-mirror.ps1` falha se o `www` ainda servir um `index-*.js` diferente do `dist/index.html`.

## Opção C — Redirect só do `index.html` (paliativo)

Enviar `deploy/www-mirror/index-redirect-only.html` como `index.html` na pasta do espelho (painel KingHost / FTP), até publicar o build completo.