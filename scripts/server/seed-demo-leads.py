#!/usr/bin/env python3
"""Insere leads de demonstração no analytics (não envia e-mail)."""
from __future__ import annotations

import random
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from backend.db import analytics_dialect, db_connection, json_param

STATUSES = ["novo", "tentativa_contato", "enviado_comercial", "nao_qualificado"]
KINDS = ["cotacao", "comercial", "embarques-frequentes"]
PATHS = [
    "/lp/cotacao",
    "/lp/cotacao-completa",
    "/lp/falar-comercial",
    "/lp/embarques-frequentes",
    "/cotacao",
    "/comercial",
    "/contato",
    "/coleta",
]
UNITS = ["na", "recife", "joao-pessoa", "natal"]

COMPANIES = [
    "Atacado Nordeste Ltda",
    "Frigorífico Vale do Catu",
    "Móveis Pantanal",
    "TechParts Recife",
    "AgroSul Distribuição",
    "Constrular PE",
    "Moda Praia Comércio",
    "Logística Estrela",
    "Papelaria Central",
    "AutoPeças Borborema",
    "Química Atlântico",
    "Eletro Bahia",
    "Cimentos Litoral",
    "FoodService JP",
    "Têxtil Bom Retiro",
]
NAMES = [
    "Marina Costa",
    "Ricardo Alves",
    "Fernanda Lima",
    "Paulo Henrique",
    "Juliana Ribeiro",
    "Carlos Eduardo",
    "Beatriz Moura",
    "Thiago Nascimento",
    "Luciana Freitas",
    "Roberto Siqueira",
    "Camila Duarte",
    "André Barbosa",
    "Patrícia Gomes",
    "Felipe Martins",
    "Aline Cavalcanti",
]


def main() -> int:
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 15
    mysql = analytics_dialect() == "mysql"
    created = 0

    with db_connection() as conn:
        with conn.cursor() as cur:
            for i in range(n):
                company = COMPANIES[i % len(COMPANIES)]
                name = NAMES[i % len(NAMES)]
                slug = company.lower().split()[0][:8]
                email = f"demo+{i+1}.{slug}@exemplo.com.br"
                phone = f"(81) 9{8000 + i:04d}-{1000 + i:04d}"
                kind = KINDS[i % len(KINDS)]
                page_path = PATHS[i % len(PATHS)]
                status = STATUSES[i % len(STATUSES)]
                has_demand = i % 4 != 3
                unit = UNITS[i % len(UNITS)]
                potential = (i + 1) * 12_500
                details = {
                    "message": f"Solicitação demo #{i+1} para visualização no admin.",
                    "frequency": ["pontual", "semanal", "mensal"][i % 3],
                }
                origin = ["Recife · PE", "João Pessoa · PB", "Natal · RN"][i % 3]
                dest = ["Fortaleza · CE", "Salvador · BA", "Maceió · AL"][i % 3]

                cur.execute(
                    """
                    INSERT INTO bomfim_leads (
                        request_id, page_path, kind, name, company, phone, email,
                        origin, destination, test_mode, details, utm,
                        pipeline_status, has_demand, indicated_unit_code, contract_potential_brl,
                        notification_status, client_receipt_status
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s, %s,
                        %s, %s, %s, %s,
                        'sent', 'skipped'
                    )
                    """,
                    (
                        str(uuid.uuid4()),
                        page_path,
                        kind,
                        name,
                        company,
                        phone,
                        email,
                        origin,
                        dest,
                        False,
                        json_param(details),
                        json_param({"utm_source": "demo", "utm_medium": "seed"}),
                        status,
                        has_demand,
                        unit,
                        potential,
                    ),
                )
                if mysql:
                    lead_id = int(cur.lastrowid)
                else:
                    row = cur.fetchone()
                    lead_id = int(row["id"])
                cur.execute(
                    "INSERT INTO bomfim_lead_status_history (lead_id, status) VALUES (%s, %s)",
                    (lead_id, status),
                )
                created += 1
        conn.commit()

    print(f"ok: {created} leads demo criados")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())