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
| GET | `/api/admin/leads.php` | Listar leads (filtros abaixo; resposta inclui `total`, `limit`, `offset`) |
| GET | `/api/admin/leads.php?id={id}` | Detalhe do lead + histórico de status + qualificação |
| PATCH | `/api/admin/leads.php` | Atualizar status e/ou qualificação (ver abaixo) |

### Status do pipeline

Valores: `novo`, `tentativa_contato`, `enviado_comercial`, `nao_qualificado`. Cada mudança de status grava uma linha em `bomfim_lead_status_history` com `changed_at`.

### Qualificação (campos no lead)

| Campo API | Tipo | Descrição |
|-----------|------|-----------|
| `hasDemand` | `true` / `false` / `null` | Cliente com demanda |
| `indicatedUnitCode` | string ou `na` | Código da unidade (`unidade.codigo`) ou `na` para não se aplica |
| `contractPotentialBrl` | int 0–200000 ou `null` | Potencial de contratação em reais |

Exemplo de `PATCH`:

```json
{
  "id": 1,
  "pipelineStatus": "enviado_comercial",
  "hasDemand": true,
  "indicatedUnitCode": "recife",
  "contractPotentialBrl": 120000
}
```

É possível enviar só qualificação ou só status. Pelo menos um campo além de `id` é obrigatório.

### Listagem com filtros (mini-CRM · Inbox)

Query params opcionais em `GET /api/admin/leads.php`:

| Param | Descrição |
|-------|-----------|
| `includeTest` | `1` inclui leads de teste |
| `status` | Etapa do funil (`novo`, `tentativa_contato`, …) |
| `kind` | `cotacao`, `embarques-frequentes`, `comercial` |
| `pagePath` | Origem exata (ex. `/contato`, `/lp/cotacao`) |
| `q` | Busca em empresa, nome, telefone, e-mail |
| `since` / `until` | Data de inclusão (`YYYY-MM-DD`) |
| `limit` / `offset` | Paginação (padrão 100, máx. 500) |
| `hasAttribution` | `1` só leads com URL/referrer/UTM; `0` sem tag |

Rótulos de origem no painel seguem [`src/data/leadSources.js`](src/data/leadSources.js).

Listagem e kanban incluem `utmSummary`, `utmSource`, `utmCampaign` e `hasAttribution` para campanha visível sem abrir a ficha.

## Formulários e tags (auditoria)

Menu **Formulários e tags**: manifesto em [`src/data/leadFormCoverage.js`](src/data/leadFormCoverage.js) e `GET /api/admin/form-coverage.php` (paths permitidos na API).

Teste rápido: abrir cada link “Abrir com tags” e enviar um lead de teste (`mod_test=true` nas LPs quando disponível). Validar na **Inbox** (filtro **Com tag**).

## Menu Site e Dados

- **Site** (expansível): Pipeline, Inbox, Formulários e tags, Unidades, Gerentes.
- **Dados** (expansível): **Visitas por página**, **Acessos com campanha**; submenu **Avançado** (tabelas SQL: sessões, eventos, cobertura, etc.).
- Leads e UTMs no **Pipeline / Inbox**, não em grade SQL no menu.
- **Conexão com banco** na sidebar fica em `<details>` recolhido (sem segundo título «Dados»).

## Visitas por página

Cada navegação no site público envia `POST /api/page-view.php` (beacon em [`PageNavigation`](src/App.jsx) via [`recordPageView.js`](src/utils/recordPageView.js)), gravando `page_view` em `bomfim_events` **em todas as rotas** (exceto `/admin`).

Menu **Dados → Visitas por página**: `GET /api/admin/page-views.php` — totais em destaque, ranking por página, `%` do total. Período: `since`/`until` ou `all=1` (todo o período). UI com presets 7 dias, 30 dias e todo o período.

## Acessos com campanha

`POST /api/campaign-touch.php` grava sessão em `bomfim_sessions` quando a URL traz UTMs (beacon no boot do site via [`leadAttribution.js`](src/utils/leadAttribution.js)).

Menu **Dados → Acessos com campanha**: `GET /api/admin/campaign-access.php` (filtro `hasUtm=1` por padrão).

## Migrations de leads

No PostgreSQL de **`BOMFIM_DATABASE_URL`**:

```bash
psql "$BOMFIM_DATABASE_URL" -f api/migrations/002_lead_pipeline.sql
psql "$BOMFIM_DATABASE_URL" -f api/migrations/003_lead_qualification.sql
psql "$BOMFIM_DATABASE_URL" -f api/migrations/004_lead_attribution.sql
```

- **002**: `pipeline_status` e `bomfim_lead_status_history`.
- **003**: novos status de funil (com migração dos valores antigos), colunas `has_demand`, `indicated_unit_code`, `contract_potential_brl`.
- **004**: `page_url` e `referrer` em `bomfim_leads` (URL completa e referrer no envio; parâmetros de campanha continuam no JSON `utm`).

No MySQL (KingHost), o deploy roda `scripts/server/apply-mysql-004.py` após o 003.

Na ficha do lead (**Origem**), o admin exibe caminho, URL completa, referrer e UTMs/click IDs gravados no envio.

O script `scripts/server/ensure-analytics-migrations.sh` aplica 002, 003 e 004 automaticamente no deploy quando `BOMFIM_DATABASE_URL` está definido.

Migração de status legados (003): `contato_feito` → `tentativa_contato`; `reuniao_marcada` e `cliente` → `enviado_comercial`.

## Mini-CRM no painel

- **Pipeline**: kanban com quatro colunas; arraste o card para mudar o status. Cards mostram formulário de origem, idade do lead e potencial.
- **Inbox**: lista filtrada (busca, status, tipo, formulário, tags, período); coluna campanha/UTM; clique na linha abre a mesma ficha do Pipeline.
- **Formulários e tags**: cobertura de quais rotas enviam lead com atribuição.
- **Acessos com campanha**: sessões com UTM gravadas antes do envio do formulário.
- **Ficha do lead**: blocos Origem (formulário + campanha UTM), Solicitação (rotas e campos do formulário), Qualificação, Linha do tempo.

Alterações no painel limpam o cache de unidades no navegador; a listagem pública pode levar até 60 s por causa do `Cache-Control` da API pública.

## Produção

No servidor use `BOMFIM_SKIP_SSH_TUNNEL=1` e `BOMFIM_SITE_DATABASE_URL` apontando para `127.0.0.1:5432/site`. O nginx deve continuar repassando `/api/*` para a API FastAPI.