from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from backend.admin_auth import require_admin
from backend.routes.leads import ALLOWED_PATHS

router = APIRouter()

FORMS_MANIFEST: list[dict[str, Any]] = [
    {"path": "/contato", "label": "Contato geral", "submitsLead": True, "hasAttribution": True},
    {"path": "/comercial", "label": "Falar com comercial", "submitsLead": True, "hasAttribution": True},
    {"path": "/coleta", "label": "Solicitar coleta", "submitsLead": True, "hasAttribution": True},
    {"path": "/cotacao", "label": "Cotação (wizard)", "submitsLead": True, "hasAttribution": True},
    {"path": "/lp/cotacao", "label": "LP · Cotação", "submitsLead": True, "hasAttribution": True},
    {"path": "/lp/cotacao-completa", "label": "LP · Cotação completa", "submitsLead": True, "hasAttribution": True},
    {"path": "/lp/embarques-frequentes", "label": "LP · Embarques frequentes", "submitsLead": True, "hasAttribution": True},
    {"path": "/lp/falar-comercial", "label": "LP · Falar com comercial", "submitsLead": True, "hasAttribution": True},
    {
        "path": "/comercial",
        "label": "Contato com rotas (RouteContactForm)",
        "submitsLead": True,
        "hasAttribution": True,
        "note": "Formulário em /contato e /comercial com destinos do planejador",
    },
    {
        "path": "/canal-de-denuncias",
        "label": "Canal de denúncias",
        "submitsLead": False,
        "hasAttribution": False,
        "note": "Protótipo — fora da API de leads",
    },
]


@router.get("/api/admin/form-coverage.php")
def form_coverage(_admin: None = Depends(require_admin)) -> JSONResponse:
    allowed = sorted(ALLOWED_PATHS)
    manifest_paths = {f["path"] for f in FORMS_MANIFEST if f.get("submitsLead")}
    drift = sorted(manifest_paths.symmetric_difference(set(allowed)))
    return JSONResponse(
        status_code=200,
        content={
            "success": True,
            "forms": FORMS_MANIFEST,
            "allowedPaths": allowed,
            "pathDrift": drift,
            "utmTestQuery": "utm_source=admin_check&utm_campaign=cobertura",
        },
        headers={"Cache-Control": "no-store"},
    )