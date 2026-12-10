from __future__ import annotations

import logging
from contextlib import contextmanager
from typing import Any, Generator

from backend.config import get_settings
from backend.db_backend import create_pool, dialect, json_param

logger = logging.getLogger(__name__)

_pool: Any = None
_pool_url: str = ""


def get_pool() -> Any:
    global _pool, _pool_url
    url = get_settings().bomfim_database_url
    if not url:
        raise RuntimeError("BOMFIM_DATABASE_URL is not configured")
    if _pool is not None and _pool_url == url:
        return _pool
    if _pool is not None:
        try:
            _pool.close()
        except Exception:
            logger.warning("Failed closing stale analytics pool", exc_info=True)
    _pool = create_pool(url, max_size=10)
    _pool_url = url
    return _pool


def analytics_dialect() -> str:
    return dialect(get_settings().bomfim_database_url)


@contextmanager
def db_connection() -> Generator[Any, None, None]:
    with get_pool().connection() as conn:
        yield conn


__all__ = ["db_connection", "json_param", "analytics_dialect", "get_pool"]