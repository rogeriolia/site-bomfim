# Administração do conteúdo (`/admin/site`)

Painel para editar **gerente** e **unidade** no banco PostgreSQL **`site`** (mesma base em desenvolvimento e produção).

## Configuração

No `.env` do processo da API (local e VPS):

```env
BOMFIM_SITE_DATABASE_URL=postgresql://...
BOMFIM_ADMIN_PASSWORD=sua_senha_forte
# Opcional (recomendado em produção):
# BOMFIM_ADMIN_SECRET=string_aleatoria_longa
```

Reinicie a API após alterar.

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

Alterações no painel limpam o cache de unidades no navegador; a listagem pública pode levar até 60 s por causa do `Cache-Control` da API pública.

## Produção

No servidor use `BOMFIM_SKIP_SSH_TUNNEL=1` e `BOMFIM_SITE_DATABASE_URL` apontando para `127.0.0.1:5432/site`. O nginx deve continuar repassando `/api/*` para a API FastAPI.