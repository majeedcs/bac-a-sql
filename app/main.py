from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.api.routes import router as api_router

app = FastAPI(title="Bac-à-SQL API")

app.include_router(api_router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Bac-à-SQL backend is running!"}


static_dir = Path(__file__).resolve().parent / "static"
app.mount("/", StaticFiles(directory=str(static_dir), html=True), name="static")