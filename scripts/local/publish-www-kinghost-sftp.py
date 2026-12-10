#!/usr/bin/env python3
"""Publica dist/ no espelho www.4lia.com.br (KingHost compartilhado, SFTP porta 22)."""
from __future__ import annotations

import os
import re
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
env_text = (ROOT / ".env").read_text(encoding="utf-8")


def get(key: str) -> str:
    override = os.environ.get(key, "").strip()
    if override:
        return override
    m = re.search(rf"^{re.escape(key)}=(.*)$", env_text, re.M)
    return m.group(1).strip().strip('"') if m else ""


def main() -> int:
    dist = ROOT / "dist"
    if not dist.is_dir():
        print("Rode npm run build antes.", file=sys.stderr)
        return 2

    host = get("BOMFIM_WWW_FTP_HOST") or get("BOMFIM_WWW_SSH_HOST")
    user = get("BOMFIM_WWW_FTP_USER") or "4lia"
    password = get("BOMFIM_WWW_FTP_PASSWORD") or get("BOMFIM_WWW_SSH_PASSWORD")
    port = int(get("BOMFIM_WWW_FTP_PORT") or "22")
    remote_dir = get("BOMFIM_WWW_WEB_ROOT") or get("BOMFIM_WWW_FTP_PATH")
    if not host or not password or not remote_dir:
        print(
            "Defina no .env: BOMFIM_WWW_FTP_HOST (host alternativo do painel KingHost), "
            "BOMFIM_WWW_FTP_PASSWORD e BOMFIM_WWW_WEB_ROOT (ex.: /home/4lia/www/site-bomfim).",
            file=sys.stderr,
        )
        return 2

    if remote_dir.startswith("~/"):
        remote_dir = f"/home/{user}/" + remote_dir[2:]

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

    with tempfile.NamedTemporaryFile(suffix=".tgz", delete=False) as tmp:
        tgz_path = Path(tmp.name)
    try:
        with tarfile.open(tgz_path, "w:gz") as tar:
            tar.add(dist, arcname=".")
        remote_tgz = f"{remote_dir.rstrip('/')}/www-dist.tgz"
        client.exec_command(f"mkdir -p {remote_dir}")[1].read()
        sftp = client.open_sftp()
        sftp.put(str(tgz_path), remote_tgz)
        sftp.close()
        htaccess = ROOT / "deploy" / "kinghost" / "site-bomfim.htaccess"
        if htaccess.is_file():
            sftp = client.open_sftp()
            sftp.put(str(htaccess), f"{remote_dir.rstrip('/')}/.htaccess")
            sftp.close()
        cmd = (
            f"cd {remote_dir} && tar -xzf www-dist.tgz && rm -f www-dist.tgz && "
            f"echo ok:www-publicado"
        )
        _, stdout, stderr = client.exec_command(cmd)
        out = stdout.read().decode(errors="replace")
        err = stderr.read().decode(errors="replace")
        if "ok:www-publicado" not in out:
            print(out or err or "falha ao extrair tarball no servidor www", file=sys.stderr)
            return 1
        print(f"ok: espelho www publicado em {user}@{host}:{remote_dir}")
        return 0
    finally:
        client.close()
        tgz_path.unlink(missing_ok=True)


if __name__ == "__main__":
    raise SystemExit(main())