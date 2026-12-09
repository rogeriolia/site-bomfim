# Deploy KingHost + MySQL (bomfim-v2)

Produção: **`https://bomfim-v2.4lia.com.br/site-bomfim/`**  
API: FastAPI (`run.py --api-only`, porta **5183**) + MySQL local.

## 1. Banco MySQL (uma vez)

No phpMyAdmin ou CLI, crie o banco (ex. `bomfim_v2`) e importe:

- [`api/schema-mysql.sql`](../../api/schema-mysql.sql)

Ou no servidor, com `.env` configurado:

```bash
bash scripts/server/ensure-mysql-schema.sh
```

## 2. `.env` no servidor

Copie [`.env.bomfim.example`](../../.env.bomfim.example) → `~/site-bomfim/.env` e preencha:

- `DB_USER`, `DB_PASSWORD`, `DB_NAME=bomfim_v2`
- `BOMFIM_DATABASE_URL` e `BOMFIM_SITE_DATABASE_URL` (mesmo banco na KingHost)
- `BOMFIM_SITE_ORIGIN=https://bomfim-v2.4lia.com.br`
- `BOMFIM_ADMIN_PASSWORD`, Brevo se usar e-mail

Rode `bash scripts/server/sync-env-from-db-vars.sh` para completar URLs se faltar.

## 3. API (primeira vez no VPS)

```bash
cd ~/site-bomfim
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python run.py --api-only --host 127.0.0.1 --port 5183
```

Systemd (se tiver permissão): ajuste `WorkingDirectory` em [`deploy/systemd/bomfim-site-api.service.example`](../../deploy/systemd/bomfim-site-api.service.example) para `~/site-bomfim`, depois:

```bash
sudo cp deploy/systemd/bomfim-site-api.service.example /etc/systemd/system/bomfim-site-api.service
sudo systemctl daemon-reload && sudo systemctl enable --now bomfim-site-api
```

**Não altere** vhosts de outros sites — só `bomfim-v2.4lia.com.br`.

Apache: proxy `/site-bomfim/api/` → `127.0.0.1:5183` (ver [`deploy/kinghost/site-bomfim.htaccess`](../../deploy/kinghost/site-bomfim.htaccess)).

## 4. Deploy do PC

```powershell
cd c:\Users\Dell\VSCodeTestes\site-bomfim
git pull
npm run deploy:kinghost
```

Isso roda `npm run build`, empacota `dist/`, `backend/`, `api/`, `scripts/server/` e envia para `~/site-bomfim` via SSH (`BOMFIM_SSH_*` no `.env` local).

Depois, no servidor:

```bash
sudo systemctl restart bomfim-site-api
```

## 5. Publicar estáticos no document root

Copie o conteúdo de **`dist/`** para a pasta web **`site-bomfim/`** do domínio e use o `.htaccess` de [`deploy/kinghost/site-bomfim.htaccess`](../../deploy/kinghost/site-bomfim.htaccess).

## 6. Validação

- `https://bomfim-v2.4lia.com.br/site-bomfim/`
- `.../site-bomfim/api/unidades.php`
- `.../site-bomfim/admin/site` (painel)