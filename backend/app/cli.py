"""Operator commands.

  python -m app.cli create-user --email reviewer@district.gov.in --name "A. Reviewer" --role reviewer
  python -m app.cli demo-seed            # two weeks of clearly labelled demonstration reports and past alerts
  python -m app.cli demo-clear           # removes every demo report and demo alert
"""
import argparse
import asyncio
import getpass
import os
import sys
from datetime import datetime, timedelta, timezone

from app import models  # noqa: F401
from app.core.security import ROLES, hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import Report, ReportStatusHistory, User
from app.services.reports import build_point

def create_user(args):
    password = os.environ.get("JALDRISHTI_NEW_USER_PASSWORD") or getpass.getpass("Password (min 10 characters): ")
    if len(password) < 10:
        sys.exit("Password must be at least 10 characters.")
    with SessionLocal() as db:
        if db.query(User).filter(User.email == args.email.lower()).first():
            sys.exit("A user with this email already exists.")
        db.add(User(email=args.email.lower(), display_name=args.name, role=args.role, organisation=args.organisation, password_hash=hash_password(password)))
        db.commit()
    print(f"Created {args.role} account for {args.email}.")


def demo_seed(_args):
    from app.services.demo import seed_demo
    with SessionLocal() as db:
        try: result = seed_demo(db)
        except ValueError as exc: sys.exit(str(exc))
    print(f"Added {result['reports']} demo reports over the last 14 days and {result['alerts']} past demo alerts. All are labelled Demo in both apps.")


def demo_clear(_args):
    from app.services.demo import clear_demo
    with SessionLocal() as db:
        result = clear_demo(db)
    print(f"Removed {result['reports']} demo reports and {result['alerts']} demo alerts.")


REGION_BOXES = {"Chamoli": (78.9, 29.9, 80.2, 31.1), "Dhemaji": (93.9, 27.1, 95.6, 27.95), "Sindhupalchok": (85.3, 27.55, 86.1, 28.3)}


def ingest_regions(args):
    """Fetch Open-Meteo forecasts on an n x n grid over each pilot district, so maps can show where rain is expected."""
    from app.ingestion.runner import ingest_open_meteo
    n = max(1, min(args.grid, 6))
    with SessionLocal() as db:
        for name, (w, s_, e, n_) in REGION_BOXES.items():
            ok = values = 0
            for i in range(n):
                for j in range(n):
                    lat = round(s_ + (n_ - s_) * (i + 0.5) / n, 3); lon = round(w + (e - w) * (j + 0.5) / n, 3)
                    try:
                        result = asyncio.run(ingest_open_meteo(db, lat, lon)); ok += 1; values += result["records_accepted"]
                    except Exception as exc:  # recorded in source health
                        print(f"  {name} {lat},{lon}: failed ({type(exc).__name__})")
            print(f"{name}: {ok}/{n * n} grid points, {values} forecast values")


def fetch_help(_args):
    """Pre-load OpenStreetMap help points for the pilot districts into the API cache."""
    from app.api.v1.help_points import help_points
    for name, (w, s_, e, n_) in REGION_BOXES.items():
        try:
            r = help_points(west=w, south=s_, east=e, north=n_, refresh=True)
            print(f"{name}: {len(r['data']['points'])} help points ({'cached copy' if r.get('stale') else 'fresh from ' + r['data']['provider']})")
        except Exception as exc:
            print(f"{name}: unavailable ({getattr(exc, 'detail', exc)})")


def main():
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    user = sub.add_parser("create-user")
    user.add_argument("--email", required=True); user.add_argument("--name", required=True)
    user.add_argument("--role", choices=ROLES, default="reviewer"); user.add_argument("--organisation", default="")
    user.set_defaults(func=create_user)
    sub.add_parser("demo-seed").set_defaults(func=demo_seed)
    sub.add_parser("demo-clear").set_defaults(func=demo_clear)
    ir = sub.add_parser("ingest-regions", help="Fetch Open-Meteo forecasts for the three pilot districts")
    ir.add_argument("--grid", type=int, default=4, help="Points per side (default 4 = 16 points per district)")
    ir.set_defaults(func=ingest_regions)
    sub.add_parser("fetch-help-points", help="Cache OpenStreetMap hospitals, police, fire stations and shelters for the pilot districts").set_defaults(func=fetch_help)
    args = parser.parse_args()
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    args.func(args)


if __name__ == "__main__":
    main()
