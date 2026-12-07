# Administração do conteúdo (`/admin/site`)

Painel com menu lateral para **acompanhamento de leads** (kanban), listagem de leads, e edição de **gerente** / **unidade** no PostgreSQL **`site`**. Leads ficam no banco **`bomfim_analytics`** (`BOMFIM_DATABASE_URL`).

## Configuração

No `.env` do processo da API (local e VPS):

```env
BOMFIM_DATABASE_URL=postgresql://...   # leads e telemetria
BOMFIM_SITE_DATABASE_URL=postgresql://...
BOMFIM_ADMIN_PASSWORD=sua_senha_forte
# Opcional (recomendado em produção):
# BOMFIM_ADMIN_SECRET=string_aleatoria_longa
```

Reinicie a API após alterar (ou `npm run deploy`, que roda `sync-env-from-db-vars.sh` e reinicia o systemd).

## Produção (VPS)

Com `DB_USER` / `DB_PASSWORD` / `DB_PORT` / `DB_NAME` no `/opt/site-bomfim/.env`, cada deploy mantém `BOMFIM_SITE_DATABASE_URL` e `BOMFIM_DATABASE_URL` derivadas automaticamente. Defina manualmente só `BOMFIM_ADMIN_PASSWORD`, Brevo e, se quiser, `BOMFIM_ADMIN_SECRET`. Use `BOMFIM_SKIP_SSH_TUNNEL=1` (o sync adiciona se faltar).

## Acesso

- URL: **`/admin/site`** (não aparece no menu; `noindex`).
- Login: senha definida em `BOMFIM_ADMIN_PASSWORD`.
- Sessão: cookie `httpOnly` ~12 h.

## API (cookie de sessão)

| Método | Rota | Uso |
|--------|------|-----|
| GET | `/api/admin/session.php` | Status da sessão |
| POST | `/api/admin/login.php` | `{ "password": "..." }` |
| POST | `/api/admin/logout.php` | Encerrar sessão |
| GET | `/api/admin/gerentes.php` | Listar gerentes |
| POST | `/api/admin/gerentes.php` | Criar gerente |
| PUT | `/api/admin/gerentes.php` | Atualizar gerente |
| GET | `/api/admin/unidades.php` | Listar unidades |
| PUT | `/api/admin/unidades.php` | Atualizar unidade |
| GET | `/api/admin/leads.php` | Listar leads (`?includeTest=1` inclui modo teste) |
| GET | `/api/admin/leads.php?id={id}` | Detalhe do lead + histórico de status |
| PATCH | `/api/admin/leads.php` | `{ "id": 1, "pipelineStatus": "contato_feito" }` |

Status do pipeline: `novo`, `contato_feito`, `reuniao_marcada`, `cliente`. Cada mudança grava uma linha em `bomfim_lead_status_history` com `changed_at`.

## Migration de leads (pipeline)

No PostgreSQL de **`BOMFIM_DATABASE_URL`**, aplicar:

```bash
psql "$BOMFIM_DATABASE_URL" -f api/migrations/002_lead_pipeline.sql
```

Isso adiciona `pipeline_status` em `bomfim_leads`, cria `bomfim_lead_status_history` e faz backfill dos leads existentes.

## Kanban no painel

- Menu **Leads · Acompanhamento**: quadro com quatro colunas; arraste o card para mudar o status.
- Clique no card para abrir detalhe, dados do formulário e linha do tempo de status.
- **Leads · Lista**: tabela somente leitura.

Alterações no painel limpam o cache de unidades no navegador; a listagem pública pode levar até 60 s por causa do `Cache-Control` da API pública.

## Produção

No servidor use `BOMFIM_SKIP_SSH_TUNNEL=1` e `BOMFIM_SITE_DATABASE_URL` apontando para `127.0.0.1:5432/site`. O nginx deve continuar repassando `/api/*` para a API FastAPI.