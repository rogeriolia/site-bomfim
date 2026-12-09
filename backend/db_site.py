from __future__ import annotations

from contextlib import contextmanager
from typing import Any, Generator

from backend.config import get_settings
from backend.db_backend import create_pool, dialect

_site_pool: Any = None


def get_site_pool() -> Any:
    global _site_pool
    if _site_pool is not None:
        return _site_pool
    url = get_settings().bomfim_site_database_url
    if not url:
        raise RuntimeError("BOMFIM_SITE_DATABASE_URL is not configured")
    _site_pool = create_pool(url, max_size=5)
    return _site_pool


def site_dialect() -> str:
    return dialect(get_settings().bomfim_site_database_url)


@contextmanager
def site_db_connection() -> Generator[Any, None, None]:
    with get_site_pool().connection() as conn:
        yield conn