#!/usr/bin/env python3
"""Publica só redirect (index.html + .htaccess) no espelho www.4lia.com.br."""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
env_text = (ROOT / ".env").read_text(encoding="utf-8") if (ROOT / ".env").is_file() else ""


def get(key: str) -> str:
    override = os.environ.get(key, "").strip()
    if override:
        return override
    m = re.search(rf"^{re.escape(key)}=(.*)$", env_text, re.M)
    return m.group(1).strip().strip('"') if m else ""


def main() -> int:
    host = get("BOMFIM_WWW_FTP_HOST") or get("BOMFIM_WWW_SSH_HOST")
    user = get("BOMFIM_WWW_FTP_USER") or "4lia"
    password = get("BOMFIM_WWW_FTP_PASSWORD") or get("BOMFIM_WWW_SSH_PASSWORD")
    port = int(get("BOMFIM_WWW_FTP_PORT") or "22")
    remote_dir = get("BOMFIM_WWW_WEB_ROOT") or get("BOMFIM_WWW_FTP_PATH")
    if not host or not password or not remote_dir:
        print(
            "Defina no .env: BOMFIM_WWW_FTP_HOST, BOMFIM_WWW_FTP_PASSWORD, "
            "BOMFIM_WWW_WEB_ROOT — ou use BOMFIM_CF_API_TOKEN (redirect no Cloudflare).",
            file=sys.stderr,
        )
        return 2

    if remote_dir.startswith("~/"):
        remote_dir = f"/home/{user}/" + remote_dir[2:]

    index_src = ROOT / "deploy" / "www-mirror" / "index-redirect-only.html"
    htaccess_src = ROOT / "deploy" / "www-mirror" / "htaccess-redirect-to-bomfim-v2"
    if not index_src.is_file() or not htaccess_src.is_file():
        print("Arquivos de redirect ausentes no repositório.", file=sys.stderr)
        return 2

    import paramiko

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        client.connect(
            hostname=host,
            port=port,
            username=user,
            password=password,
            timeout=60,
            allow_agent=False,
            look_for_keys=False,
        )
    except Exception as e:
        print(f"SFTP falhou ({user}@{host}:{port}): {e}", file=sys.stderr)
        return 1

    try:
        client.exec_command(f"mkdir -p {remote_dir}")[1].read()
        sftp = client.open_sftp()
        remote_index = f"{remote_dir.rstrip('/')}/index.html"
        remote_htaccess = f"{remote_dir.rstrip('/')}/.htaccess"
        sftp.put(str(index_src), remote_index)
        sftp.put(str(htaccess_src), remote_htaccess)
        sftp.close()
        print(f"ok: redirect www em {user}@{host}:{remote_dir} -> bomfim-v2")
        return 0
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())