"""Vercel entry point: the JALDRISHTI FastAPI app as one Python function.

This is a demonstration deployment. Vercel functions have no lasting disk, so the database is a SQLite file in
/tmp that is created on each cold start with the labelled demo data, one demo coordinator account and fresh
Open-Meteo forecasts. Anything added while it runs (reports, alerts) lasts until the function goes cold.
For a lasting deployment, set DATABASE_URL to a PostgreSQL + PostGIS database instead."""
import asyncio
import logging
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/jaldrishti.db")
os.environ.setdefault("HELP_CACHE_DIR", "/tmp/help_points")
os.environ.setdefault("TRUST_PROXY_HEADERS", "true")
os.environ.setdefault("APP_ENV", "demo")

from app import models  # noqa: E402,F401
from app.core.config import settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402,F401  (Vercel serves this ASGI app)
from app.models import User  # noqa: E402
from app.services.demo import has_demo, seed_demo  # noqa: E402

log = logging.getLogger("jaldrishti.vercel")
# Centre of each pilot district, so the rain clock and rain maps have a real forecast to show.
DISTRICT_CENTRES = [(30.4, 79.32), (27.48, 94.58), (27.95, 85.69)]


def _bootstrap() -> None:
    if engine.dialect.name != "sqlite":
        return  # a real database is managed with Alembic, not here
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        email, password = os.environ.get("DEMO_LOGIN_EMAIL", "").strip().lower(), os.environ.get("DEMO_LOGIN_PASSWORD", "")
        if email and len(password) >= 10 and not db.query(User).filter(User.email == email).first():
            db.add(User(email=email, display_name="Demo Coordinator", role="coordinator", organisation="JALDRISHTI demo", password_hash=hash_password(password)))
            db.commit()
        if not has_demo(db):
            seed_demo(db)
        from app.ingestion.runner import ingest_open_meteo
        for lat, lon in DISTRICT_CENTRES:
            try:
                asyncio.run(ingest_open_meteo(db, lat, lon))
            except Exception as exc:  # recorded in source health; the apps show the forecast as unavailable
                log.warning("forecast ingest failed for %s,%s: %s", lat, lon, type(exc).__name__)


try:
    _bootstrap()
except Exception:  # never stop the API from starting; health checks will show what is missing
    log.exception("demo bootstrap failed")

if not settings.secret_key:
    log.warning("SECRET_KEY is not set: console sign-ins end when the function restarts")
