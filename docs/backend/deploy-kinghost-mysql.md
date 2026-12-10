# Deploy KingHost + MySQL (bomfim-v2)

Produção: **`https://bomfim-v2.4lia.com.br/site-bomfim/`**  
API: FastAPI na porta **5183** (só `127.0.0.1`) + MySQL no mesmo servidor.

## Mapa do servidor (usuário `bomfim`)

| O quê | Caminho |
|--------|---------|
| Código + venv + `.env` | `~/site-bomfim/` |
| Site público (HTML/JS/CSS) | `~/htdocs/bomfim-v2.4lia.com.br/site-bomfim/` via front `:8090` (nginx deve repassar para 8090, **não** só `/opt/site-bomfim/dist`) |
| Deploy do PC | `npm run deploy:kinghost` (preenche as duas pastas acima) |

O domínio na pasta `htdocs` hoje só tem `.well-known` — o primeiro deploy cria a subpasta `site-bomfim/`.

---

## Primeiro deploy (checklist)

Faça **nesta ordem**. O commit no GitHub já está ok; falta só publicar no servidor.

### Passo 0 — No seu PC

1. Envie o código (se ainda não fez): `git push origin main`
2. No `.env` **local** (não vai pro Git), confira SSH para deploy:
   - `BOMFIM_SSH_USER=bomfim`
   - `BOMFIM_SSH_TUNNEL=bomfim@177.153.59.252` (ou host que a KingHost indicar)
   - `BOMFIM_SSH_PASSWORD=` ou chave em `BOMFIM_SSH_KEY`
3. Build + upload:
   ```powershell
   cd c:\Users\Dell\VSCodeTestes\site-bomfim
   git pull
   npm run deploy:kinghost
   ```
   Isso gera `dist/`, envia para `~/site-bomfim`, instala o Python no venv e publica os estáticos em `~/htdocs/.../site-bomfim/`.

### Passo 1 — MySQL no painel KingHost

1. Crie um banco (nome sugerido: `bomfim_v2` — use o nome **exato** que o painel mostrar, às vezes com prefixo do usuário).
2. Crie usuário/senha com acesso a esse banco.
3. Anote host (geralmente `127.0.0.1`), porta `3306`, banco, usuário e senha.

### Passo 2 — `.env` no servidor (uma vez)

SSH:

```bash
ssh bomfim@177.153.59.252
cd ~/site-bomfim
nano .env
```

Copie o conteúdo de [`.env.bomfim.example`](../../.env.bomfim.example) e preencha pelo menos:

- `DB_USER`, `DB_PASSWORD`, `DB_NAME` (nome real do banco no painel)
- `BOMFIM_ADMIN_PASSWORD` (senha do painel `/admin/site`)
- `BOMFIM_SITE_ORIGIN=https://bomfim-v2.4lia.com.br`

Depois:

```bash
bash scripts/server/sync-env-from-db-vars.sh
bash scripts/server/ensure-mysql-schema.sh
```

(Ou importe manualmente no phpMyAdmin: [`api/schema-mysql.sql`](../../api/schema-mysql.sql).)

Seed MySQL (unidades + gerentes): [`api/seed-unidades-gerentes-mysql.sql`](../../api/seed-unidades-gerentes-mysql.sql) — rodado por `ensure-mysql-schema.sh` ou `bash scripts/server/ensure-mysql-seed.sh`.

Imagens das unidades: arquivos estáticos em `public/assets/units/` (no ar em `/site-bomfim/assets/units/` após o deploy). O banco guarda só o nome (`recife.webp`, etc.).

### Passo 3 — Subir a API (sem `sudo`)

Na KingHost o usuário `bomfim` **não** grava em `/etc/systemd/system`. Use **systemd do usuário**:

```bash
cd ~/site-bomfim
bash scripts/server/install-api-user-service.sh
```

Teste no próprio servidor:

```bash
curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5183/api/unidades.php
```

(deve responder `200` ou JSON, não “connection refused”.)

**Importante:** com `Linger=no`, ao fechar o SSH a API pode parar. Peça à KingHost para habilitar **linger** no usuário `bomfim`, ou mantenha processo via suporte. Enquanto testa, pode rodar em primeiro plano:

```bash
cd ~/site-bomfim && .venv/bin/python run.py --api-only --host 127.0.0.1 --port 5183
```

### Passo 4 — Porta **8090** (502 nginx sem chamar suporte)

O nginx da KingHost **já está configurado**; ele manda o tráfego para **`http://127.0.0.1:8090`**.  
Você **não** edita `/etc/nginx`. O 502 aparece quando **nada escuta na 8090**.

Suba o “front” (só Python da stdlib):

```bash
cd ~/site-bomfim
setsid python3 scripts/server/kinghost-front-8090.py </dev/null >>~/logs/front-8090.log 2>&1 &
curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8090/site-bomfim/
```

Deve retornar **200**. Depois teste no navegador: `https://bomfim-v2.4lia.com.br/site-bomfim/`

Para reiniciar após reboot (systemd do usuário):

```bash
bash scripts/server/install-front-8090-user-service.sh
```

**Persistência:** `loginctl enable-linger bomfim` (uma vez; mantém `systemd --user` após logout). Crontab `@reboot`: `bash scripts/server/ensure-kinghost-services.sh`.

Se aparecer **502**, no SSH: `systemctl --user start bomfim-front-8090 bomfim-site-api`

### Passo 5 — Apache / Cloudflare

- O arquivo [`.htaccess`](../../deploy/kinghost/site-bomfim.htaccess) já vai para `~/htdocs/.../site-bomfim/.htaccess` no deploy.
- Ele faz proxy de `/site-bomfim/api/*` → `http://127.0.0.1:5183/api/*`.
- Se a API responde em `127.0.0.1:5183` mas o site público dá **502** na API, falta **mod_proxy** no Apache — abra chamado na KingHost citando proxy para `127.0.0.1:5183` no vhost `bomfim-v2.4lia.com.br`.
- No Cloudflare: DNS do subdomínio apontando para o IP da VPS (`177.153.59.252`); SSL “Full” ou “Full (strict)” conforme certificado na origem.

### Passo 6 — Validação no navegador

- `https://bomfim-v2.4lia.com.br/site-bomfim/`
- `https://bomfim-v2.4lia.com.br/site-bomfim/api/unidades.php`
- `https://bomfim-v2.4lia.com.br/site-bomfim/admin/site` (login com `BOMFIM_ADMIN_PASSWORD`)

---

## Deploys seguintes

```powershell
git pull
npm run deploy:kinghost
```

No servidor (se a API já estiver no systemd --user):

```bash
systemctl --user restart bomfim-site-api
```

(O script `deploy:kinghost` já tenta restart automático.)

---

## Referência rápida

### Banco

- Schema: [`api/schema-mysql.sql`](../../api/schema-mysql.sql)
- `bash scripts/server/ensure-mysql-schema.sh`

### Variáveis

- Modelo: [`.env.bomfim.example`](../../.env.bomfim.example)
- Pasta web customizada (raro): `BOMFIM_WEB_ROOT=~/htdocs/outro/site-bomfim` antes de `publish-static-kinghost.sh`

### Systemd com root (só se tiver sudo)

[`deploy/systemd/bomfim-site-api.service.example`](../../deploy/systemd/bomfim-site-api.service.example) — ajuste `WorkingDirectory` para `/home/bomfim/site-bomfim` e `User=bomfim`.