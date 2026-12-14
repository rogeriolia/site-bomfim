from fastapi import FastAPI

from backend.routes import (
    admin,
    admin_analytics,
    admin_campaign,
    admin_form_coverage,
    admin_leads,
    admin_page_views,
    campaign_touch,
    page_view,
    coverage,
    leads,
    telemetry,
    unidades,
)

app = FastAPI(title="Bomfim Site API", docs_url=None, redoc_url=None)


@app.get("/")
def api_root() -> dict:
    return {
        "service": "bomfim-site-api",
        "message": "Esta porta é só a API. O site abre em http://localhost:5173/ (python run.py ou npm run dev).",
        "endpoints": [
            "POST /api/leads.php",
            "POST /api/telemetry.php",
            "POST /api/campaign-touch.php",
            "POST /api/page-view.php",
            "POST /api/coverage-check.php",
            "GET /api/unidades.php",
            "POST /api/admin/login.php",
            "GET /api/admin/gerentes.php",
            "GET /api/admin/unidades.php",
            "GET /api/admin/leads.php",
            "PATCH /api/admin/leads.php",
        ],
    }


app.include_router(leads.router)
app.include_router(campaign_touch.router)
app.include_router(page_view.router)
app.include_router(telemetry.router)
app.include_router(coverage.router)
app.include_router(unidades.router)
app.include_router(admin.router)
app.include_router(admin_leads.router)
app.include_router(admin_analytics.router)
app.include_router(admin_form_coverage.router)
app.include_router(admin_campaign.router)
app.include_router(admin_page_views.router)