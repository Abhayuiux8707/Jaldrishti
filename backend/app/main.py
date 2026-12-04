import logging
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app import models  # noqa: F401 — register ORM tables with metadata
from app.api.v1.router import router as api_router
from app.core.config import settings
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.ingestion.runner import get_or_create_source

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("jaldrishti.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Lightweight local mode is self-initializing; Postgres is managed only through Alembic migrations.
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    with SessionLocal() as db:
        get_or_create_source(db)
    yield


app = FastAPI(title="JALDRISHTI API", version="1.0.0", description="Community incident reports and provenance-aware environmental data. Decision support only; not an emergency warning service.", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=False, allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["Authorization", "Content-Type", "Idempotency-Key"])
rate_windows = defaultdict(deque)


@app.middleware("http")
async def request_controls(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    request.state.request_id = request_id
    started = time.monotonic()
    size = request.headers.get("content-length")
    if size and size.isdigit() and int(size) > settings.max_request_bytes:
        return JSONResponse(status_code=413, content={"error": {"code": "request_too_large", "message": "Request body exceeds the configured size limit.", "request_id": request_id}}, headers={"X-Request-ID": request_id})
    client = request.client.host if request.client else "unknown"
    if settings.trust_proxy_headers:
        client = request.headers.get("x-real-ip") or request.headers.get("x-forwarded-for", client).split(",")[0].strip()
    if request.url.path.startswith("/api/v1/weather/tiles/"):
        client = f"tiles:{client}"  # map tiles come in bursts; they have their own bucket and upstream cap
    now = time.monotonic()
    window = rate_windows[client]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= settings.rate_limit_per_minute * (5 if client.startswith("tiles:") else 1):
        return JSONResponse(status_code=429, content={"error": {"code": "rate_limited", "message": "Too many requests. Try again shortly.", "request_id": request_id}}, headers={"X-Request-ID": request_id, "Retry-After": "60"})
    window.append(now)
    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        logger.info("request complete", extra={"request_id": request_id, "method": request.method, "path": request.url.path, "status_code": response.status_code, "duration_ms": round((time.monotonic() - started) * 1000)})
        return response
    except Exception:
        logger.exception("unhandled request error", extra={"request_id": request_id, "path": request.url.path})
        return JSONResponse(status_code=500, content={"error": {"code": "internal_error", "message": "The request could not be completed.", "request_id": request_id}}, headers={"X-Request-ID": request_id})


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    details = [{"field": ".".join(str(p) for p in error["loc"] if p != "body"), "message": error["msg"], "type": error["type"]} for error in exc.errors()]
    return JSONResponse(status_code=422, content={"error": {"code": "validation_error", "message": "The request contains invalid fields.", "request_id": request.state.request_id, "details": details}})


@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc: SQLAlchemyError):
    logger.exception("database operation failed", extra={"request_id": request.state.request_id, "path": request.url.path})
    return JSONResponse(status_code=503, content={"error": {"code": "database_unavailable", "message": "The database could not complete this request.", "request_id": request.state.request_id}})


@app.get("/health/live", tags=["health"])
def live():
    return {"status": "live"}


@app.get("/health/ready", tags=["health"])
def ready():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
            if engine.dialect.name == "postgresql":
                connection.execute(text("SELECT PostGIS_Version()"))
        return {"status": "ready", "database": "connected", "spatial_extension": "postgis" if engine.dialect.name == "postgresql" else "not_available_in_sqlite_development"}
    except Exception:
        logger.exception("readiness check failed")
        return JSONResponse(status_code=503, content={"status": "not_ready", "database": "unavailable"})


@app.get("/health", tags=["health"])
def health():
    return ready()


app.include_router(api_router)
