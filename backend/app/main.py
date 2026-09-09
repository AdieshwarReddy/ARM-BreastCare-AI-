import sys
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Ensure backend directory is in sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.core.config import settings
from app.api.routes import router as api_router
from app.services.ml_service import ml_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: load ML model and verify pipeline
    print(f"[{settings.PROJECT_NAME}] Starting up server v{settings.VERSION}...")
    ml_service.load_model()
    if ml_service.is_loaded:
        print(f"[{settings.PROJECT_NAME}] ML Model Pipeline loaded successfully: {ml_service.metadata.get('model_name')}")
    else:
        print(f"[{settings.PROJECT_NAME}] WARNING: ML model could not be loaded on startup.")
    yield
    # Shutdown
    print(f"[{settings.PROJECT_NAME}] Shutting down...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "Production-grade REST API for Breast Cancer Risk Classification using supervised ML pipelines. "
        "Trained on the Wisconsin Diagnostic Breast Cancer (WDBC) dataset. "
        "Academic final-year project and portfolio demonstration."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_origin_regex=r"http://localhost:\d+|http://127\.0\.0\.1:\d+|https://.*\.vercel\.app|https://.*\.netlify\.app|https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "Internal Server Error",
            "detail": str(exc),
            "path": request.url.path
        }
    )

# Mount Routes
app.include_router(api_router, prefix="/api")
app.include_router(api_router, prefix="")  # Allows /health directly at root as well


@app.get("/", tags=["Root"])
def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "docs": "/docs",
        "health": "/health",
        "api_endpoints": {
            "predict": "POST /api/predict",
            "model_info": "GET /api/model-info",
            "sample_data": "GET /api/sample-data",
            "predictions": "GET /api/predictions"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
