"""Testa SSH na KingHost lendo .env (chave, senha, usuário, porta). Uso interno."""
from __future__ import annotations

import re
import socket
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
env_text = (ROOT / ".env").read_text(encoding="utf-8")


def get(key: str) -> str:
    m = re.search(rf"^{re.escape(key)}=(.*)$", env_text, re.M)
    return m.group(1).strip().strip('"') if m else ""


def expand(path: str) -> Path:
    p = path.replace("~", str(Path.home()))
    return Path(p).expanduser().resolve()


host = get("BOMFIM_SSH_HOST") or get("DB_HOST") or "177.153.59.252"
tunnel = get("BOMFIM_SSH_TUNNEL")
user_from_tunnel = get("BOMFIM_SSH_USER") or "root"
if tunnel and "@" in tunnel:
    tun_user, host_from_tunnel = tunnel.split("@", 1)
    if not get("BOMFIM_SSH_USER"):
        user_from_tunnel = tun_user
    host = host_from_tunnel or host

port = int(get("BOMFIM_SSH_PORT") or "22")
password = get("BOMFIM_SSH_PASSWORD")
key_path = get("BOMFIM_SSH_KEY")
extra_user = get("BOMFIM_SSH_USER")

users = []
for u in (extra_user, user_from_tunnel, "bomfim", "root", "admin", "ubuntu", "centos"):
    if u and u not in users:
        users.append(u)

key_paths: list[Path] = []
if key_path:
    key_paths.append(expand(key_path))
for name in ("site_bomfim_deploy", "id_ed25519", "kinghost", "kinghost_deploy"):
    p = Path.home() / ".ssh" / name
    if p.is_file() and p not in key_paths:
        key_paths.append(p)

hosts = [host]
if tunnel and "@" in tunnel:
    h = tunnel.split("@", 1)[1]
    if h not in hosts:
        hosts.insert(0, h)
for alt in ("bomfim-v2.4lia.com.br",):
    if alt not in hosts:
        hosts.append(alt)

ports = [port]
for p in (22, 2222, 22022):
    if p not in ports:
        ports.append(p)

print(f"hosts={hosts} users={users} ports={ports} keys={[str(p) for p in key_paths]}")

try:
    import paramiko
except ImportError:
    import subprocess

    subprocess.check_call([sys.executable, "-m", "pip", "install", "paramiko", "-q"])
    import paramiko


def port_open(h: str, p: int) -> bool:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(6)
    try:
        s.connect((h, p))
        return True
    except OSError:
        return False
    finally:
        s.close()


open_targets: list[tuple[str, int]] = []
for h in hosts:
    try:
        ip = socket.gethostbyname(h)
    except socket.gaierror:
        print(f"DNS fail: {h}")
        continue
    for p in ports:
        ok = port_open(ip, p)
        print(f"tcp {ip}:{p} -> {'open' if ok else 'closed/timeout'}")
        if ok:
            open_targets.append((h, p))

if not open_targets:
    print("\nNenhuma porta SSH aberta nos hosts testados.")
    sys.exit(2)

for h, p in open_targets:
    for user in users:
        client = paramiko.SSHClient()
        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        for kp in key_paths:
            try:
                client.connect(
                    h,
                    port=p,
                    username=user,
                    key_filename=str(kp),
                    timeout=15,
                    allow_agent=False,
                    look_for_keys=False,
                )
                _, stdout, _ = client.exec_command("id && uname -a")
                print(f"\nSUCCESS key user={user} host={h} port={p} key={kp.name}")
                print(stdout.read().decode())
                client.close()
                sys.exit(0)
            except Exception as e:
                print(f"key fail user={user} {h}:{p} {kp.name}: {type(e).__name__}")
            finally:
                client.close()
        if password:
            client = paramiko.SSHClient()
            client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            try:
                client.connect(
                    h,
                    port=p,
                    username=user,
                    password=password,
                    timeout=15,
                    allow_agent=False,
                    look_for_keys=False,
                )
                _, stdout, _ = client.exec_command("id && uname -a")
                print(f"\nSUCCESS password user={user} host={h} port={p}")
                print(stdout.read().decode())
                client.close()
                sys.exit(0)
            except Exception as e:
                print(f"password fail user={user} {h}:{p}: {type(e).__name__}")
            finally:
                client.close()

print("\nNenhuma combinação autenticou.")
sys.exit(1)