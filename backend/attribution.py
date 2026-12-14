from __future__ import annotations

import json
from typing import Any


def parse_utm(value: Any) -> dict[str, Any]:
    if value is None:
        return {}
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except json.JSONDecodeError:
            return {}
    return {}


def utm_summary(utm: Any) -> str | None:
    data = parse_utm(utm)
    if not data:
        return None
    parts: list[str] = []
    for key, val in data.items():
        if val is None or str(val).strip() == "":
            continue
        parts.append(f"{key}={val}")
    return " · ".join(parts) if parts else None


def utm_field(utm: Any, field: str) -> str | None:
    data = parse_utm(utm)
    val = data.get(field)
    if val is None or str(val).strip() == "":
        return None
    return str(val).strip()


def lead_has_attribution(row: dict[str, Any]) -> bool:
    page_url = row.get("page_url")
    referrer = row.get("referrer")
    if page_url and str(page_url).strip():
        return True
    if referrer and str(referrer).strip():
        return True
    return bool(parse_utm(row.get("utm")))


def attribution_payload_from_row(row: dict[str, Any]) -> dict[str, Any]:
    utm = row.get("utm")
    return {
        "utmSummary": utm_summary(utm),
        "utmSource": utm_field(utm, "utm_source"),
        "utmCampaign": utm_field(utm, "utm_campaign"),
        "hasAttribution": lead_has_attribution(row),
    }