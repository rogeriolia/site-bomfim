"""Varre portas TCP comuns de SSH/SFTP no host do .env e tenta login com senha."""
from __future__ import annotations

import concurrent.futures
import re
import socket
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
env_text = (ROOT / ".env").read_text(encoding="utf-8")

COMMON_PORTS = [
    21, 22, 80, 443, 222, 587, 2022, 2200, 2202, 2222, 2224, 3306, 5432,
    8022, 8080, 8443, 9922, 10022, 12580, 22022, 22222, 22000, 49152,
]


def get(key: str) -> str:
    m = re.search(rf"^{re.escape(key)}=(.*)$", env_text, re.M)
    return m.group(1).strip().strip('"') if m else ""


def tcp_open(ip: str, port: int, timeout: float = 4.0) -> bool:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(timeout)
    try:
        s.connect((ip, port))
        return True
    except OSError:
        return False
    finally:
        s.close()


def main() -> int:
    host = get("BOMFIM_SSH_HOST") or get("DB_HOST") or "177.153.59.252"
    tunnel = get("BOMFIM_SSH_TUNNEL")
    user = get("BOMFIM_SSH_USER") or "bomfim"
    if tunnel and "@" in tunnel:
        user = tunnel.split("@", 1)[0]
        host = tunnel.split("@", 1)[1] or host
    password = get("BOMFIM_SSH_PASSWORD")
    env_port = get("BOMFIM_SSH_PORT")
    ports = list(COMMON_PORTS)
    if env_port:
        p = int(env_port)
        if p not in ports:
            ports.insert(0, p)

    hosts = [host]
    for alt in ("ftp.bomfim-v2.4lia.com.br", "bomfim-v2.4lia.com.br"):
        if alt not in hosts:
            hosts.append(alt)

    print(f"Usuario: {user} | senha no .env: {'sim' if password else 'nao'}")
    open_ports: list[tuple[str, str, int]] = []

    for h in hosts:
        try:
            ip = socket.gethostbyname(h)
        except socket.gaierror as e:
            print(f"DNS falhou {h}: {e}")
            continue
        print(f"\n--- {h} -> {ip} ---")

        def check(port: int) -> tuple[int, bool]:
            return port, tcp_open(ip, port)

        with concurrent.futures.ThreadPoolExecutor(max_workers=24) as ex:
            for port, ok in ex.map(check, ports):
                banner = "OPEN" if ok else "...."
                if ok:
                    print(f"  {port:5d} OPEN")
                    open_ports.append((h, ip, port))
                else:
                    print(f"  {port:5d} ....", end="\r")

    if not open_ports:
        print("\nNenhuma porta TCP aberta na lista testada.")
        return 2

  # SSH tenta nas portas abertas (prioridade 22, 2222, etc.)
    ssh_ports = [p for _, _, p in open_ports if p in (22, 222, 2222, 2202, 2022, 22022, 22222, 8022, 9922, 10022)]
    if not ssh_ports:
        ssh_ports = [p for _, _, p in open_ports]

    if not password:
        print("\nPortas abertas encontradas; defina BOMFIM_SSH_PASSWORD para testar login.")
        for h, ip, p in open_ports:
            print(f"  {h} ({ip}):{p}")
        return 3

    import paramiko

    for h, ip, p in open_ports:
        if p not in ssh_ports and p not in (22, 2222, 22022, 2022):
            continue
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        try:
            client.connect(
                h,
                port=p,
                username=user,
                password=password,
                timeout=12,
                allow_agent=False,
                look_for_keys=False,
                banner_timeout=12,
            )
            _, stdout, _ = client.exec_command("id 2>/dev/null; hostname 2>/dev/null; echo OK")
            out = stdout.read().decode().strip()
            print(f"\n*** SSH OK: {user}@{h}:{p} ***")
            print(out)
            print(f"\nAdicione no .env: BOMFIM_SSH_PORT={p}")
            client.close()
            return 0
        except paramiko.ssh_exception.SSHException as e:
            msg = str(e)[:80]
            if "Error reading SSH protocol banner" not in msg:
                print(f"  SSH auth/protocol {h}:{p} -> {type(e).__name__}: {msg}")
        except Exception as e:
            print(f"  nao-SSH ou bloqueado {h}:{p} -> {type(e).__name__}")
        finally:
            client.close()

    print("\nPortas abertas mas nenhuma aceitou SSH com esse usuario/senha:")
    for h, ip, p in open_ports:
        print(f"  {ip}:{p} ({h})")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())