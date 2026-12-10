"""Executa um comando remoto na KingHost via senha ou chave (.env)."""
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


def main() -> int:
    if len(sys.argv) < 2:
        print("Uso: python ssh-run-kinghost.py 'comando remoto'", file=sys.stderr)
        return 2
    cmd = sys.argv[1]
    tunnel = get("BOMFIM_SSH_TUNNEL")
    host = get("BOMFIM_SSH_HOST") or get("DB_HOST") or "177.153.59.252"
    if tunnel and "@" in tunnel:
        user, host = tunnel.split("@", 1)
    else:
        user = get("BOMFIM_SSH_USER") or "bomfim"
    port = int(get("BOMFIM_SSH_PORT") or "22")
    password = get("BOMFIM_SSH_PASSWORD")
    key_path = get("BOMFIM_SSH_KEY")
    if not password and not key_path:
        print("Defina BOMFIM_SSH_PASSWORD ou BOMFIM_SSH_KEY no .env", file=sys.stderr)
        return 2

    import paramiko

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    kwargs: dict = {
        "hostname": host,
        "port": port,
        "username": user,
        "timeout": 20,
        "allow_agent": False,
        "look_for_keys": False,
    }
    key_file = Path(key_path).expanduser() if key_path else None
    if key_file and key_file.is_file():
        kwargs["key_filename"] = str(key_file)
    else:
        kwargs["password"] = password

    try:
        client.connect(**kwargs)
    except Exception as e:
        print(f"Falha SSH ({user}@{host}:{port}): {e}", file=sys.stderr)
        return 1

    _, stdout, stderr = client.exec_command(cmd, get_pty=True)
    out = stdout.read().decode(errors="replace")
    err = stderr.read().decode(errors="replace")
    if out:
        print(out, end="" if out.endswith("\n") else "\n")
    if err:
        print(err, file=sys.stderr, end="" if err.endswith("\n") else "\n")
    code = stdout.channel.recv_exit_status()
    client.close()
    return code


if __name__ == "__main__":
    raise SystemExit(main())