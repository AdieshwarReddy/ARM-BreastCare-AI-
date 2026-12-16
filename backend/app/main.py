import sys
import os
import time
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

# Ensure backend directory is in sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.core.config import settings
from app.core.limiter import limiter
from app.api.routes import router as api_router
from app.services.ml_service import ml_service
from app.services.metrics_service import metrics_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("arm_breastcare_api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s v%s...", settings.PROJECT_NAME, settings.VERSION)
    ml_service.load_model()
    if ml_service.is_loaded:
        logger.info(
            "Loaded %d models; active default=%s",
            len(ml_service.available_model_keys),
            ml_service.active_model_key,
        )
    else:
        logger.warning("ML models could not be loaded on startup.")
    yield
    logger.info("Shutting down %s...", settings.PROJECT_NAME)


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        f"{settings.PROJECT_SUBTITLE}. REST API for educational AI/ML classification "
        "using the 30-feature Wisconsin Diagnostic Breast Cancer (WDBC) benchmark dataset. "
        "Not a clinical diagnostic tool."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_origin_regex=r"http://localhost:\d+|http://127\.0\.0\.1:\d+|https://.*\.vercel\.app|https://.*\.netlify\.app|https://.*\.onrender\.com|https://.*\.pages\.dev",
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Admin-Key"],
)


@app.middleware("http")
async def security_headers_and_telemetry(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    metrics_service.record_request(elapsed_ms, response.status_code)

    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.2f}"
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error on %s: %s", request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "Internal Server Error",
            "path": request.url.path,
        },
    )


# Mount API routes under /api
app.include_router(api_router, prefix="/api")

# Expose /health at root for Render / Docker health checks without shadowing SPA routes like /models or /dataset
from app.api.routes import health_check
app.add_api_route("/health", health_check, methods=["GET"], tags=["System"])

# Mount compiled React frontend if bundled into backend/static/
STATIC_DIR = os.path.join(BASE_DIR, "static")
if os.path.exists(STATIC_DIR):
    from fastapi.staticfiles import StaticFiles
    from fastapi.responses import FileResponse

    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        # Never swallow unknown /api/* paths into SPA HTML
        if full_path.startswith("api/") or full_path == "api":
            return JSONResponse(status_code=404, content={"detail": "API endpoint not found"})
        target = os.path.abspath(os.path.join(STATIC_DIR, full_path))
        if target.startswith(os.path.abspath(STATIC_DIR)) and full_path and os.path.isfile(target):
            return FileResponse(target)
        index_file = os.path.join(STATIC_DIR, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return JSONResponse(status_code=404, content={"detail": "Not Found"})
else:
    @app.get("/", tags=["Root"])
    def root():
        return {
            "service": settings.PROJECT_NAME,
            "subtitle": settings.PROJECT_SUBTITLE,
            "tagline": settings.PROJECT_TAGLINE,
            "version": settings.VERSION,
            "status": "online",
            "docs": "/docs",
            "health": "/health",
            "ready": "/api/ready",
        }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
