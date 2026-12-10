#!/usr/bin/env python3
import json
import re
import sys
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[2]
text = (root / ".env").read_text(encoding="utf-8")
m = re.search(r"^BOMFIM_ADMIN_PASSWORD=(.*)$", text, re.M)
if not m:
    sys.exit("no password")
pw = m.group(1).strip().strip('"')
body = json.dumps({"password": pw}).encode()
base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8090/site-bomfim/api/admin"
req = urllib.request.Request(
    f"{base}/login.php",
    data=body,
    method="POST",
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req) as r:
    cookie = r.headers.get("Set-Cookie", "").split(";")[0]
req2 = urllib.request.Request(f"{base}/status.php", headers={"Cookie": cookie})
with urllib.request.urlopen(req2) as r2:
    print(r2.read().decode())