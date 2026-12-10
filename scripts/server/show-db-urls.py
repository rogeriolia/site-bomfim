#!/usr/bin/env python3
from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv
load_dotenv(ROOT / ".env")
from backend.config import get_settings
s = get_settings()
def redact(u):
    if "@" in u:
        pre, rest = u.split("@", 1)
        return "***@" + rest
    return u
print("analytics", redact(s.bomfim_database_url))
print("site", redact(s.bomfim_site_database_url))