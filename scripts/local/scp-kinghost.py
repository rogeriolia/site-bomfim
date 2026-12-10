"""Envia um arquivo para a KingHost via SFTP (senha ou chave no .env)."""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
env_text = (ROOT / ".env").read_text(encoding="utf-8")


def get(key: str) -> str:
    override = os.environ.get(key, "").strip()
    if override:
        return override
    m = re.search(rf"^{re.escape(key)}=(.*)$", env_text, re.M)
    return m.group(1).strip().strip('"') if m else ""


def connect():
    import paramiko

    tunnel = get("BOMFIM_SSH_TUNNEL")
    host = get("BOMFIM_SSH_HOST") or get("DB_HOST") or "177.153.59.252"
    if tunnel and "@" in tunnel:
        user, host = tunnel.split("@", 1)
    else:
        user = get("BOMFIM_SSH_USER") or "bomfim"
    port = int(get("BOMFIM_SSH_PORT") or "22")
    password = get("BOMFIM_SSH_PASSWORD")
    key_path = get("BOMFIM_SSH_KEY")
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    kwargs: dict = {
        "hostname": host,
        "port": port,
        "username": user,
        "timeout": 60,
        "allow_agent": False,
        "look_for_keys": False,
    }
    if key_path and Path(key_path).expanduser().is_file():
        kwargs["key_filename"] = str(Path(key_path).expanduser())
    else:
        if not password:
            raise SystemExit("Defina BOMFIM_SSH_PASSWORD ou BOMFIM_SSH_KEY no .env")
        kwargs["password"] = password
    client.connect(**kwargs)
    return client


def main() -> int:
    if len(sys.argv) != 3:
        print("Uso: python scp-kinghost.py arquivo_local caminho_remoto", file=sys.stderr)
        return 2
    local = Path(sys.argv[1]).resolve()
    remote = sys.argv[2]
    tunnel = get("BOMFIM_SSH_TUNNEL")
    user = get("BOMFIM_SSH_USER") or "bomfim"
    if tunnel and "@" in tunnel:
        user = tunnel.split("@", 1)[0]
    if remote.startswith("~/"):
        remote = f"/home/{user}/" + remote[2:]
    if not local.is_file():
        print(f"Arquivo inexistente: {local}", file=sys.stderr)
        return 2
    client = connect()
    try:
        sftp = client.open_sftp()
        sftp.put(str(local), remote)
        sftp.close()
    finally:
        client.close()
    print(f"ok: {local.name} -> {remote}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())