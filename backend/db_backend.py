"""Conexão PostgreSQL (psycopg) ou MySQL (PyMySQL) conforme a URL."""
from __future__ import annotations

import json
import logging
import threading
from contextlib import contextmanager
from typing import Any, Generator
from urllib.parse import unquote, urlparse

logger = logging.getLogger(__name__)


def url_is_mysql(url: str) -> bool:
    scheme = urlparse(url).scheme.lower()
    return scheme.startswith("mysql")


def _parse_mysql_url(url: str) -> dict[str, Any]:
    normalized = url.replace("mysql+pymysql://", "mysql://", 1)
    parsed = urlparse(normalized)
    db = parsed.path.lstrip("/").split("?")[0]
    return {
        "host": parsed.hostname or "127.0.0.1",
        "port": parsed.port or 3306,
        "user": unquote(parsed.username or ""),
        "password": unquote(parsed.password or ""),
        "database": db,
    }


class _MySQLPool:
    def __init__(self, url: str, max_size: int = 10) -> None:
        import pymysql
        from pymysql.cursors import DictCursor

        self._pymysql = pymysql
        self._DictCursor = DictCursor
        self._cfg = _parse_mysql_url(url)
        self._max_size = max_size
        self._lock = threading.Lock()
        self._available: list[Any] = []
        self._in_use = 0

    def _connect(self) -> Any:
        return self._pymysql.connect(
            cursorclass=self._DictCursor,
            charset="utf8mb4",
            autocommit=False,
            connect_timeout=15,
            **self._cfg,
        )

    @contextmanager
    def connection(self) -> Generator[Any, None, None]:
        conn = None
        with self._lock:
            if self._available:
                conn = self._available.pop()
            elif self._in_use < self._max_size:
                conn = self._connect()
                self._in_use += 1
            else:
                conn = self._connect()
        try:
            yield conn
        finally:
            with self._lock:
                try:
                    self._available.append(conn)
                except Exception:
                    try:
                        conn.close()
                    except Exception:
                        pass


class _PostgresPool:
    def __init__(self, url: str, min_size: int = 1, max_size: int = 10) -> None:
        from psycopg.rows import dict_row
        from psycopg_pool import ConnectionPool

        self._pool = ConnectionPool(
            conninfo=url,
            min_size=min_size,
            max_size=max_size,
            kwargs={"row_factory": dict_row},
        )

    @contextmanager
    def connection(self) -> Generator[Any, None, None]:
        with self._pool.connection() as conn:
            yield conn


def create_pool(url: str, max_size: int = 10) -> _MySQLPool | _PostgresPool:
    if not url:
        raise RuntimeError("database URL is empty")
    if url_is_mysql(url):
        return _MySQLPool(url, max_size=max_size)
    return _PostgresPool(url, min_size=1, max_size=max_size)


def json_param(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False)


def dialect(url: str) -> str:
    return "mysql" if url_is_mysql(url) else "postgres"


def count_expr(url: str) -> str:
    return "CAST(COUNT(*) AS UNSIGNED)" if url_is_mysql(url) else "COUNT(*)::int"


def current_database_sql(url: str) -> str:
    return "SELECT DATABASE() AS db" if url_is_mysql(url) else "SELECT current_database() AS db"


def last_insert_id(cur: Any, url: str) -> int:
    if url_is_mysql(url):
        return int(cur.lastrowid)
    row = cur.fetchone()
    return int(row["id"])