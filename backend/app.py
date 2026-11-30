from fastapi import FastAPI

from backend.routes import admin, coverage, leads, telemetry, unidades

app = FastAPI(title="Bomfim Site API", docs_url=None, redoc_url=None)


@app.get("/")
def api_root() -> dict:
    return {
        "service": "bomfim-site-api",
        "message": "Esta porta é só a API. O site abre em http://localhost:5173/ (python run.py ou npm run dev).",
        "endpoints": [
            "POST /api/leads.php",
            "POST /api/telemetry.php",
            "POST /api/coverage-check.php",
            "GET /api/unidades.php",
            "POST /api/admin/login.php",
            "GET /api/admin/gerentes.php",
            "GET /api/admin/unidades.php",
        ],
    }


app.include_router(leads.router)
app.include_router(telemetry.router)
app.include_router(coverage.router)
app.include_router(unidades.router)
app.include_router(admin.router)