#!/usr/bin/env bash
# Garante BOMFIM_SITE_DATABASE_URL e BOMFIM_DATABASE_URL a partir de DB_* no .env.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/.env"
[[ -f "$ENV_FILE" ]] || exit 0

python3 - "$ENV_FILE" << 'PY'
import re
import sys
from pathlib import Path
from urllib.parse import quote_plus

p = Path(sys.argv[1])
text = p.read_text(encoding="utf-8")


def get(key: str) -> str:
    m = re.search(rf"^{re.escape(key)}=(.*)$", text, re.M)
    if not m:
        return ""
    v = m.group(1).strip()
    if len(v) >= 2 and v[0] == v[-1] == '"':
        v = v[1:-1]
    return v


def has_active(key: str) -> bool:
    return bool(re.search(rf"^{re.escape(key)}=", text, re.M))


changed = False
engine = get("BOMFIM_DB_ENGINE").lower()
port = get("DB_PORT") or ("3306" if engine == "mysql" else "5432")
if not engine:
    engine = "mysql" if port == "3306" else "postgres"
user = get("DB_USER") or ("root" if engine == "mysql" else "postgres")
password = get("DB_PASSWORD")
host = get("DB_HOST") or "127.0.0.1"


def make_url(dbname: str) -> str:
    auth = f"{user}:{quote_plus(password)}"
    if engine == "mysql":
        return f"mysql+pymysql://{auth}@{host}:{port}/{dbname}"
    return f"postgresql://{auth}@{host}:{port}/{dbname}"


if not has_active("BOMFIM_SITE_DATABASE_URL"):
    dbname = get("DB_NAME") or ("bomfim_v2" if engine == "mysql" else "site")
    if not password:
        print("skip: DB_PASSWORD ausente", file=sys.stderr)
        sys.exit(0)
    url = make_url(dbname)
    text = text.rstrip() + f"\n\nBOMFIM_SITE_DATABASE_URL={url}\n"
    changed = True

if not has_active("BOMFIM_DATABASE_URL"):
    text = re.sub(r"^#\s*BOMFIM_DATABASE_URL=.*\n?", "", text, flags=re.M)
    if engine == "mysql":
        analytics_db = get("DB_NAME") or get("BOMFIM_ANALYTICS_DB_NAME") or "bomfim_v2"
    else:
        analytics_db = get("BOMFIM_ANALYTICS_DB_NAME") or "bomfim_analytics"
    if not password:
        print("skip: DB_PASSWORD ausente (analytics)", file=sys.stderr)
    else:
        url = make_url(analytics_db)
        text = text.rstrip() + f"\n\nBOMFIM_DATABASE_URL={url}\n"
        changed = True

if not has_active("BOMFIM_SKIP_SSH_TUNNEL"):
    text = text.rstrip() + "\nBOMFIM_SKIP_SSH_TUNNEL=1\n"
    changed = True

origin = get("BOMFIM_SITE_ORIGIN")
if origin.endswith("/site-bomfim") or origin == "https://site-bomfim.4lia.com.br":
    text = re.sub(
        r"^BOMFIM_SITE_ORIGIN=.*$",
        "BOMFIM_SITE_ORIGIN=https://bomfim-v2.4lia.com.br",
        text,
        flags=re.M,
    )
    changed = True

if changed:
    p.write_text(text, encoding="utf-8")
    print(f"ok: .env sincronizado (URLs {engine})")
else:
    print("ok: .env já tinha BOMFIM_SITE_DATABASE_URL e BOMFIM_DATABASE_URL")
PY