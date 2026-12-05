"""Demonstration data: two weeks of plausible activity across the three pilot districts.

Every record made here is labelled: reports have source_type="demo" and a DEMO- number, alerts carry
metadata demo=True, and reviewer names end in "(demo)". Both apps show a "Demo" badge on all of it,
and clear_demo() removes it completely. Places are real towns; events and people are invented."""
import random
from uuid import NAMESPACE_URL, uuid5
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.db.session import engine
from app.models import Alert, IncidentAssignment, IncidentNote, Report, ReportStatusHistory, VerificationRecord
from app.services.reports import CATEGORY_LABELS, build_point

REVIEWERS = ["R. Negi (demo)", "P. Bisht (demo)", "A. Gogoi (demo)", "M. Saikia (demo)", "S. Tamang (demo)", "K. Shrestha (demo)"]
DISTRICT_REVIEWERS = {"Chamoli": REVIEWERS[:2], "Dhemaji": REVIEWERS[2:4], "Sindhupalchok": REVIEWERS[4:]}
TEAMS = {"Chamoli": ["SDRF team", "PWD / Roads", "District EOC", "Police"], "Dhemaji": ["NDRF team", "District EOC", "Health team", "Revenue officials"], "Sindhupalchok": ["District EOC", "Police", "PWD / Roads", "Health team"]}

# (district, region, country, place, lat, lon)
PLACES = {
    "Chamoli": [("Joshimath, near Marwari bridge", 30.556, 79.565), ("Gopeshwar–Chamoli road, km 4", 30.409, 79.328), ("Karnaprayag market", 30.262, 79.218),
                ("Tharali, Pindar riverside", 30.071, 79.519), ("Pipalkoti bazaar", 30.43, 79.43), ("Ghat block, Nandakini bank", 30.235, 79.433),
                ("Nandprayag confluence", 30.333, 79.316), ("Badrinath highway near Helang", 30.5, 79.49)],
    "Dhemaji": [("Silapathar, ward 3", 27.596, 94.723), ("Jonai, Simen river embankment", 27.83, 95.22), ("Dhemaji town, NH-15 crossing", 27.482, 94.579),
                ("Gogamukh tea garden road", 27.39, 94.36), ("Bordoloni chariali", 27.38, 94.27), ("Machkhowa, Jiadhal riverside", 27.5, 94.52),
                ("Sissiborgaon village", 27.53, 94.77)],
    "Sindhupalchok": [("Melamchi bazaar", 27.832, 85.573), ("Chautara–Barhabise road", 27.79, 85.9), ("Barhabise, Bhotekoshi bank", 27.787, 85.896),
                      ("Bahrabise–Tatopani highway", 27.9, 85.95), ("Jalbire village", 27.81, 85.79), ("Helambu trail, Sermathang", 28.05, 85.6)],
}
REGION = {"Chamoli": ("Uttarakhand", "IN"), "Dhemaji": ("Assam", "IN"), "Sindhupalchok": ("Bagmati", "NP")}
TEXT = {
    "flooding": ["Knee-deep water in lanes near the market; families moving belongings upstairs.", "Water over the road near the crossing; buses stopped.", "Fields under water since morning, school road closed."],
    "flash-flood": ["Sudden rise in the river with heavy sediment and logs.", "Stream turned brown and loud within minutes, water over the footbridge."],
    "rising-water": ["River visibly higher than this morning; water reaching the lower steps by the ghat.", "Water level up about one metre since last night."],
    "landslide": ["Fresh slip on the slope above the path. No one hurt.", "Small debris flow onto the road after heavy rain; stones still falling."],
    "blocked-road": ["Debris across one lane after overnight rain. Small vehicles passing slowly.", "Rockfall blocking the road near the bend."],
    "infrastructure": ["Embankment surface cracked over roughly 20 metres.", "Culvert partly washed out; edge of road sagging."],
    "heavy-rainfall-impact": ["Drain overflowing onto the main market road.", "Very heavy rain for two hours, water entering ground-floor shops."],
    "people-at-risk": ["SOS: elderly couple stuck on the first floor, water rising.", "SOS: group of workers cut off on the far bank."],
}
DISTRICT_CATS = {"Chamoli": ["landslide", "blocked-road", "rising-water", "flash-flood", "heavy-rainfall-impact", "infrastructure"],
                 "Dhemaji": ["flooding", "flooding", "rising-water", "infrastructure", "heavy-rainfall-impact"],
                 "Sindhupalchok": ["landslide", "blocked-road", "flash-flood", "rising-water"]}
PAST_ALERTS = [
    ("Chamoli", "watch", "heavy-rain", "Heavy rain watch for Chamoli", "Very heavy rain is likely in the upper Alaknanda valley tonight. Avoid river paths and hill roads after dark.", 9),
    ("Dhemaji", "warning", "flood", "Flood warning: Jiadhal and Simen rivers", "Rivers are expected to rise above the danger mark near Machkhowa and Jonai. Move valuables and livestock to higher ground.", 6),
    ("Sindhupalchok", "advisory", "landslide", "Landslide advisory: Araniko highway", "Loose slopes near Barhabise after recent rain. Travel only in daylight and follow police instructions.", 3),
]


def _aware(dt):
    return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def has_demo(db: Session) -> bool:
    return db.query(Report).filter_by(source_type="demo").count() > 0


def seed_demo(db: Session, days: int = 14) -> dict:
    if has_demo(db):
        raise ValueError("Demo data already exists. Clear it first.")
    rnd = random.Random(7)
    now = datetime.now(timezone.utc)
    reports = 0
    plan = []
    for district, places in PLACES.items():
        n = {"Chamoli": 16, "Dhemaji": 14, "Sindhupalchok": 10}[district]
        for _ in range(n):
            age_h = rnd.choice([rnd.uniform(1, 30), rnd.uniform(30, 24 * days)])  # half recent, half spread over the period
            plan.append((age_h, district, rnd.choice(places), rnd.choice(DISTRICT_CATS[district])))
    plan.sort(key=lambda p: -p[0])
    for i, (age_h, district, (place, lat, lon), category) in enumerate(plan):
        region, cc = REGION[district]
        created = now - timedelta(hours=age_h)
        lat += rnd.uniform(-0.01, 0.01); lon += rnd.uniform(-0.01, 0.01)
        # Older reports have been through more of the process.
        if age_h > 72: verification, operational = rnd.choice([("verified", "resolved"), ("verified", "closed"), ("rejected", "closed"), ("duplicate", "closed"), ("verified", "resolved")])
        elif age_h > 12: verification, operational = rnd.choice([("verified", "monitoring"), ("verified", "response_initiated"), ("under_review", "acknowledged"), ("needs_more_information", "new"), ("verified", "resolved")])
        else: verification, operational = rnd.choice([("unverified", "new"), ("unverified", "new"), ("under_review", "acknowledged"), ("verified", "monitoring")])
        severity = rnd.choice(["low", "moderate", "moderate", "high", None])
        report = Report(id=uuid5(NAMESPACE_URL, f"https://jaldrishti.app/demo/report/{i + 1}"), report_number=f"DEMO-{i + 1:03d}", category=category, title=CATEGORY_LABELS.get(category, category), description=rnd.choice(TEXT[category]),
                        reporter_severity=severity, severity_assessor="reporter" if severity else None,
                        location_name=place, location_precision="map_pin", location_source="map_pin", latitude=round(lat, 4), longitude=round(lon, 4),
                        location=build_point(lat, lon) if engine.dialect.name == "postgresql" else f"POINT({lon} {lat})",
                        district=district, state_or_region=region, country_code=cc, source_type="demo", delivery_state="received",
                        verification_state=verification, operational_state=operational, created_at=created, updated_at=created, metadata_json={"demo": True})
        db.add(report); db.flush(); reports += 1
        who = rnd.choice(DISTRICT_REVIEWERS[district])
        t = created + timedelta(minutes=rnd.randint(4, 25))
        db.add(ReportStatusHistory(report_id=report.id, dimension="delivery", new_status="received", changed_by="system", actor_type="system", reason="Report validated and stored.", created_at=created))
        if verification != "unverified":
            db.add(ReportStatusHistory(report_id=report.id, dimension="verification", previous_status="unverified", new_status="under_review", changed_by=who, actor_type="demo", reason="Opened for review.", created_at=t))
            if verification != "under_review":
                t += timedelta(minutes=rnd.randint(8, 50))
                reason = {"verified": "Reporter called back; matches nearby reports.", "rejected": "Could not confirm with the reporter or field staff.", "duplicate": "Same event as an earlier report.", "needs_more_information": "Asked the reporter for a photo."}[verification]
                db.add(ReportStatusHistory(report_id=report.id, dimension="verification", previous_status="under_review", new_status=verification, changed_by=who, actor_type="demo", reason=reason, created_at=t))
                db.add(VerificationRecord(report_id=report.id, result=verification, method=rnd.choice(["phone_callback", "field_team", "cross_reference"]), reviewer_id=who, notes=reason, created_at=t))
        steps = {"new": [], "acknowledged": ["acknowledged"], "monitoring": ["acknowledged", "monitoring"], "response_initiated": ["acknowledged", "response_initiated"],
                 "resolved": ["acknowledged", "response_initiated", "resolved"], "closed": ["acknowledged", "closed"]}[operational]
        prev = "new"
        for step in steps:
            t += timedelta(minutes=rnd.randint(10, 90))
            db.add(ReportStatusHistory(report_id=report.id, dimension="operational", previous_status=prev, new_status=step, changed_by=who, actor_type="demo", reason={"acknowledged": "Seen by the district control room.", "monitoring": "Watching river levels.", "response_initiated": "Team dispatched.", "resolved": "Road cleared / water receded.", "closed": "No further action needed."}[step], created_at=t))
            if step == "response_initiated":
                db.add(IncidentAssignment(report_id=report.id, team=rnd.choice(TEAMS[district]), note="Dispatched from the district control room.", assigned_by=who, created_at=t))
            prev = step
        if rnd.random() < 0.3 and steps:
            db.add(IncidentNote(report_id=report.id, author=who, body=rnd.choice(["Spoke to the gram pradhan; situation stable.", "Field team on site, will update in 1 hour.", "Asked police to stop traffic at the bend."]), created_at=t + timedelta(minutes=5)))
    for n, (district, severity, category, title, body, days_ago) in enumerate(PAST_ALERTS):
        issued = now - timedelta(days=days_ago, hours=3)
        db.add(Alert(id=uuid5(NAMESPACE_URL, f"https://jaldrishti.app/demo/alert/{n + 1}"), category=category, severity=severity, title=title, description=body, origin_type="authority", issued_at=issued, valid_from=issued,
                     valid_until=issued + timedelta(hours=18), state="ended", source_reference="JALDRISHTI console (demo)",
                     metadata_json={"district": district, "issuer": f"{district} district control room", "issued_by": rnd.choice(DISTRICT_REVIEWERS[district]), "actions": [], "demo": True}))
    db.commit()
    return {"reports": reports, "alerts": len(PAST_ALERTS)}


def clear_demo(db: Session) -> dict:
    ids = [r.id for r in db.query(Report.id).filter_by(source_type="demo").all()]
    for model in (ReportStatusHistory, VerificationRecord, IncidentAssignment, IncidentNote):
        db.query(model).filter(model.report_id.in_(ids)).delete(synchronize_session=False)
    count = db.query(Report).filter(Report.id.in_(ids)).delete(synchronize_session=False)
    alerts = [a for a in db.query(Alert).all() if (a.metadata_json or {}).get("demo")]
    for a in alerts: db.delete(a)
    db.commit()
    return {"reports": count, "alerts": len(alerts)}
