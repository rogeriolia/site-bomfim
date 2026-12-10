#!/usr/bin/env python3
"""
Front HTTP na porta 8090 — o que o nginx da KingHost espera (upstream 127.0.0.1:8090).

Serve ~/htdocs/bomfim-v2.4lia.com.br e faz proxy de /site-bomfim/api/* → API (5183).
Rode com systemd --user (deploy/systemd/bomfim-front-8090.user.service.example).
"""
from __future__ import annotations

import mimetypes
import os
import sys
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
load = ROOT / ".env"
if load.is_file():
    for line in load.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, val = line.partition("=")
        key, val = key.strip(), val.strip().strip('"')
        if key:
            os.environ[key] = val

HTDOC = Path(
    os.environ.get(
        "BOMFIM_HTDOC_ROOT",
        str(Path.home() / "htdocs" / "bomfim-v2.4lia.com.br"),
    )
).resolve()
API_UPSTREAM = os.environ.get("BOMFIM_API_UPSTREAM", "http://127.0.0.1:5183").rstrip("/")
BIND = os.environ.get("BOMFIM_FRONT_BIND", "127.0.0.1")
PORT = int(os.environ.get("BOMFIM_FRONT_PORT", "8090"))
SPA_PREFIX = "/site-bomfim/"


class Handler(BaseHTTPRequestHandler):
    server_version = "bomfim-front/1"

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def do_GET(self) -> None:
        self._dispatch()

    def do_HEAD(self) -> None:
        self._dispatch(head_only=True)

    def do_POST(self) -> None:
        self._dispatch()

    def do_PUT(self) -> None:
        self._dispatch()

    def do_PATCH(self) -> None:
        self._dispatch()

    def do_DELETE(self) -> None:
        self._dispatch()

    def do_OPTIONS(self) -> None:
        self._dispatch()

    def _redirect(self, location: str, head_only: bool) -> None:
        self.send_response(301)
        self.send_header("Location", location)
        self.end_headers()

    def _dispatch(self, head_only: bool = False) -> None:
        path = self.path.split("?", 1)[0]
        qs = f"?{self.path.split('?', 1)[1]}" if "?" in self.path else ""
        if path in ("", "/"):
            self._redirect(f"/site-bomfim/{qs}", head_only)
            return
        if path == "/admin" or path.startswith("/admin/"):
            self._redirect(f"/site-bomfim{path}{qs}", head_only)
            return
        if path.startswith("/site-bomfim/api/"):
            self._proxy_api(head_only)
            return
        if path == "/site-bomfim":
            self.send_response(301)
            self.send_header("Location", "/site-bomfim/")
            self.end_headers()
            return
        if path.startswith("/assets/"):
            self._serve_static(f"{SPA_PREFIX}assets/{path[len('/assets/'):]}", head_only)
            return
        self._serve_static(path, head_only)

    def _proxy_api(self, head_only: bool) -> None:
        upstream_path = self.path
        if upstream_path.startswith("/site-bomfim/api/"):
            upstream_path = "/api/" + upstream_path[len("/site-bomfim/api/") :]
        url = f"{API_UPSTREAM}{upstream_path}"
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length and self.command != "GET" else None
        headers = {k: v for k, v in self.headers.items() if k.lower() != "host"}
        if "x-forwarded-proto" not in {k.lower() for k in headers}:
            headers["X-Forwarded-Proto"] = self.headers.get("X-Forwarded-Proto", "https")
        req = Request(url, data=body, headers=headers, method=self.command)
        try:
            with urlopen(req, timeout=120) as resp:
                self.send_response(resp.status)
                for k, v in resp.headers.items():
                    if k.lower() in {"transfer-encoding", "connection"}:
                        continue
                    self.send_header(k, v)
                self.end_headers()
                if not head_only:
                    while True:
                        chunk = resp.read(65536)
                        if not chunk:
                            break
                        self.wfile.write(chunk)
        except HTTPError as e:
            self.send_response(e.code)
            self.end_headers()
            if not head_only:
                self.wfile.write(e.read())
        except URLError as e:
            self.send_error(502, f"API indisponível: {e.reason}")

    def _serve_static(self, path: str, head_only: bool) -> None:
        rel = path.lstrip("/")
        file_path = (HTDOC / rel).resolve()
        try:
            file_path.relative_to(HTDOC)
        except ValueError:
            self.send_error(403)
            return
        if file_path.is_dir():
            file_path = file_path / "index.html"
        if not file_path.is_file() and path.startswith(SPA_PREFIX):
            file_path = (HTDOC / "site-bomfim" / "index.html").resolve()
        if not file_path.is_file():
            self.send_error(404)
            return
        ctype, _ = mimetypes.guess_type(str(file_path))
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(file_path.stat().st_size))
        if file_path.name in {"index.html", "deploy-boot.js"} or path.rstrip("/").endswith(
            "site-bomfim"
        ):
            self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
            self.send_header("Clear-Site-Data", '"cache"')
        elif "/assets/" in path and file_path.suffix in {".js", ".css", ".woff2", ".webp"}:
            self.send_header("Cache-Control", "public, max-age=86400, must-revalidate")
        self.end_headers()
        if not head_only:
            self.wfile.write(file_path.read_bytes())


def main() -> None:
    if not HTDOC.is_dir():
        print(f"HTDOC inexistente: {HTDOC}", file=sys.stderr)
        sys.exit(1)
    httpd = ThreadingHTTPServer((BIND, PORT), Handler)
    print(f"ok: front {BIND}:{PORT} → {HTDOC} (API {API_UPSTREAM})", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()