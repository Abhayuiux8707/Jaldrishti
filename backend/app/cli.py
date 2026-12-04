"""Operator commands.

  python -m app.cli create-user --email reviewer@district.gov.in --name "A. Reviewer" --role reviewer
  python -m app.cli demo-seed            # clearly labelled demonstration reports (source_type="demo")
  python -m app.cli demo-clear           # removes every demo report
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

# Real towns, approximate public coordinates. Report text is invented for demonstration and is labelled as such everywhere.
DEMO = [
    ("Chamoli", "Uttarakhand", "IN", "Joshimath, near Marwari bridge", 30.556, 79.565, "rising-water", "Alaknanda visibly higher than this morning; water reaching the lower steps by the ghat.", "verified", "monitoring", 5),
    ("Chamoli", "Uttarakhand", "IN", "Gopeshwar–Chamoli road, km 4", 30.409, 79.328, "blocked-road", "Debris across one lane after overnight rain. Small vehicles passing slowly.", "under_review", "acknowledged", 9),
    ("Chamoli", "Uttarakhand", "IN", "Karnaprayag market", 30.262, 79.218, "heavy-rainfall-impact", "Drain overflowing onto the main market road.", "unverified", "new", 2),
    ("Chamoli", "Uttarakhand", "IN", "Tharali, Pindar riverside", 30.071, 79.519, "landslide", "Fresh slip on the slope above the riverside path. No one hurt.", "needs_more_information", "new", 20),
    ("Dhemaji", "Assam", "IN", "Silapathar, ward 3", 27.596, 94.723, "flooding", "Knee-deep water in lanes near the market; families moving belongings upstairs.", "verified", "response_initiated", 30),
    ("Dhemaji", "Assam", "IN", "Jonai, Simen river embankment", 27.83, 95.22, "infrastructure", "Embankment surface cracked over roughly 20 metres.", "unverified", "new", 1),
    ("Dhemaji", "Assam", "IN", "Dhemaji town, NH-15 crossing", 27.482, 94.579, "flooding", "Water over the road near the crossing; buses stopped.", "verified", "resolved", 50),
    ("Sindhupalchok", "Bagmati", "NP", "Melamchi bazaar", 27.832, 85.573, "flash-flood", "Sudden rise in Melamchi river with heavy sediment.", "under_review", "monitoring", 7),
    ("Sindhupalchok", "Bagmati", "NP", "Chautara–Barhabise road", 27.79, 85.9, "blocked-road", "Rockfall blocking the road near the bend.", "unverified", "new", 3),
]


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
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        if db.query(Report).filter_by(source_type="demo").count():
            sys.exit("Demo reports already exist. Run demo-clear first.")
        for i, (district, region, cc, place, lat, lon, category, text, verification, operational, hours) in enumerate(DEMO):
            created = now - timedelta(hours=hours)
            report = Report(report_number=f"DEMO-{i + 1:03d}", category=category, title=category, description=text, location_name=place, location_precision="map_pin",
                            location_source="map_pin", latitude=lat, longitude=lon, location=build_point(lat, lon) if engine.dialect.name == "postgresql" else f"POINT({lon} {lat})",
                            district=district, state_or_region=region, country_code=cc, source_type="demo", delivery_state="received", verification_state=verification,
                            operational_state=operational, created_at=created, updated_at=created, metadata_json={"demo": True})
            db.add(report); db.flush()
            db.add(ReportStatusHistory(report_id=report.id, dimension="delivery", new_status="received", changed_by="Demo data", actor_type="demo", reason="Demonstration record.", created_at=created))
            if verification != "unverified":
                db.add(ReportStatusHistory(report_id=report.id, dimension="verification", previous_status="unverified", new_status=verification, changed_by="Demo data", actor_type="demo", reason="Demonstration record.", created_at=created + timedelta(minutes=40)))
            if operational != "new":
                db.add(ReportStatusHistory(report_id=report.id, dimension="operational", previous_status="new", new_status=operational, changed_by="Demo data", actor_type="demo", reason="Demonstration record.", created_at=created + timedelta(minutes=55)))
        db.commit()
    print(f"Added {len(DEMO)} demo reports. They are labelled DEMO in both apps.")


def demo_clear(_args):
    with SessionLocal() as db:
        count = 0
        for report in db.query(Report).filter_by(source_type="demo").all():
            db.delete(report); count += 1
        db.commit()
    print(f"Removed {count} demo reports.")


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
