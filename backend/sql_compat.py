"""Fragmentos SQL por dialeto (PostgreSQL dev / MySQL produção)."""
from __future__ import annotations

from backend.db_backend import dialect as _dialect


def _is_mysql(url: str) -> bool:
    return _dialect(url) == "mysql"


def upsert_session_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT INTO bomfim_sessions(session_id, first_path, last_path, utm)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                last_path = VALUES(last_path),
                last_seen = CURRENT_TIMESTAMP(6)
        """
    return """
        INSERT INTO bomfim_sessions(session_id, first_path, last_path, utm)
        VALUES (%s, %s, %s, %s::jsonb)
        ON CONFLICT(session_id) DO UPDATE SET
            last_path = EXCLUDED.last_path,
            last_seen = NOW()
    """


def insert_conversion_event_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT IGNORE INTO bomfim_events(session_id, page_path, event_type, payload)
            VALUES (%s, %s, 'conversion', %s)
        """
    return """
        INSERT INTO bomfim_events(session_id, page_path, event_type, payload)
        VALUES (%s, %s, 'conversion', %s::jsonb)
        ON CONFLICT DO NOTHING
    """


def insert_lead_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT INTO bomfim_leads(
                request_id, session_id, page_path, kind, name, company, phone, email,
                origin, origin_cep, destination, destination_cep, test_mode, details, utm,
                page_url, referrer
            ) VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s, %s
            )
            ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
        """
    return """
        INSERT INTO bomfim_leads(
            request_id, session_id, page_path, kind, name, company, phone, email,
            origin, origin_cep, destination, destination_cep, test_mode, details, utm,
            page_url, referrer
        ) VALUES (
            %s, %s, %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb, %s, %s
        )
        ON CONFLICT(request_id) DO UPDATE SET request_id = EXCLUDED.request_id
        RETURNING id, notification_status, client_receipt_status
    """


def telemetry_session_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT INTO bomfim_sessions(session_id, first_path, last_path, referrer_host, utm)
            VALUES (%s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                last_path = VALUES(last_path),
                last_seen = CURRENT_TIMESTAMP(6),
                utm = IF(JSON_LENGTH(bomfim_sessions.utm) = 0, VALUES(utm), bomfim_sessions.utm)
        """
    return """
        INSERT INTO bomfim_sessions(session_id, first_path, last_path, referrer_host, utm)
        VALUES (%s, %s, %s, %s, %s::jsonb)
        ON CONFLICT(session_id) DO UPDATE SET
            last_path = EXCLUDED.last_path,
            last_seen = NOW(),
            utm = CASE
                WHEN bomfim_sessions.utm = '{}'::jsonb THEN EXCLUDED.utm
                ELSE bomfim_sessions.utm
            END
    """


def telemetry_event_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT INTO bomfim_events(session_id, page_path, event_type, x, y, payload)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
    return """
        INSERT INTO bomfim_events(session_id, page_path, event_type, x, y, payload)
        VALUES (%s, %s, %s, %s, %s, %s::jsonb)
    """


def coverage_city_sql(mysql: bool) -> str:
    if mysql:
        return """
            SELECT city, uf, unit_code, availability
            FROM bomfim_coverage_base
            WHERE uf = %s AND LOWER(city) = LOWER(%s)
            ORDER BY availability = 'standard' DESC
            LIMIT 20
        """
    return """
        SELECT city, uf, unit_code, availability
        FROM bomfim_coverage_base
        WHERE uf = %s AND lower(unaccent(city)) = lower(unaccent(%s))
        ORDER BY availability = 'standard' DESC
        LIMIT 20
    """


def coverage_insert_sql(mysql: bool) -> str:
    if mysql:
        return """
            INSERT INTO bomfim_coverage_checks(
                session_id, page_path, query_type, query_value, uf, coverage_status, unit_codes
            ) VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
    return """
        INSERT INTO bomfim_coverage_checks(
            session_id, page_path, query_type, query_value, uf, coverage_status, unit_codes
        ) VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb)
    """


def gerentes_list_sql(mysql: bool) -> str:
    cnt = "CAST(COUNT(u.id) AS UNSIGNED)" if mysql else "count(u.id)::int"
    return f"""
        SELECT g.*, {cnt} AS units_count
        FROM gerente g
        LEFT JOIN unidade u ON u.gerente_id = g.id
        GROUP BY g.id
        ORDER BY g.nome
    """