"""Authority console API. Every route requires a signed-in authority account.

Numbers returned here are computed from stored records only. Missing signals are reported
as missing, never filled with defaults.
"""
import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.v1.reports import report_record
from app.core.security import Actor, require_authority, require_coordinator
from app.db.session import get_db
from app.models import (AuditLog, DataSource, EnvironmentalObservation, IncidentAssignment, IncidentNote, IngestionRun,
                        Report, ReportStatusHistory, VerificationRecord)
from app.services import audit
from app.services.freshness import freshness_state

router = APIRouter(prefix="/authority", tags=["authority console"])
REVIEW_STATES = ("unverified", "under_review", "needs_more_information")
OPEN_OPERATIONAL = ("new", "acknowledged", "monitoring", "response_initiated")


def iso(value: datetime | None) -> str | None:
    if value is None:
        return None
    return (value if value.tzinfo else value.replace(tzinfo=timezone.utc)).isoformat()


def aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def haversine_km(lat1, lon1, lat2, lon2) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(a))


@router.get("/overview")
def overview(days: int = Query(14, ge=1, le=90), _actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    rows = db.query(Report.verification_state, Report.operational_state, Report.category, Report.created_at, Report.source_type).all()
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=days - 1)).date()
    daily = Counter(aware(r.created_at).date().isoformat() for r in rows if aware(r.created_at).date() >= start)
    timeline = [{"date": d, "count": daily.get(d, 0)} for d in ((start + timedelta(days=i)).isoformat() for i in range(days))]
    sources = []
    for source in db.query(DataSource).order_by(DataSource.name).all():
        last_run = db.query(IngestionRun).filter_by(source_id=source.id).order_by(IngestionRun.started_at.desc()).first()
        sources.append({"id": str(source.id), "name": source.name, "provider": source.provider, "source_type": source.source_type, "health_state": source.health_state,
                        "freshness": freshness_state(source.last_success_at, source.update_frequency_minutes), "last_success_at": iso(source.last_success_at),
                        "last_run_status": last_run.status if last_run else None, "observations": db.query(EnvironmentalObservation).filter_by(source_id=source.id).count()})
    return {"data": {
        "total_reports": len(rows),
        "awaiting_review": sum(r.verification_state in REVIEW_STATES for r in rows),
        "verified": sum(r.verification_state == "verified" for r in rows),
        "open_incidents": sum(r.operational_state in OPEN_OPERATIONAL and r.verification_state not in ("rejected", "duplicate") for r in rows),
        "demo_reports": sum(r.source_type == "demo" for r in rows),
        "by_verification": dict(Counter(r.verification_state for r in rows)),
        "by_operational": dict(Counter(r.operational_state for r in rows)),
        "by_category": dict(Counter(r.category for r in rows)),
        "daily": timeline,
        "sources": sources,
        "generated_at": now.isoformat(),
    }}


@router.get("/reports")
def authority_reports(queue: bool = False, verification_status: str | None = None, operational_status: str | None = None, category: str | None = None,
                      q: str | None = Query(None, max_length=120), include_demo: bool = True, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                      _actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    query = db.query(Report)
    if queue: query = query.filter(Report.verification_state.in_(REVIEW_STATES))
    if verification_status: query = query.filter(Report.verification_state == verification_status)
    if operational_status: query = query.filter(Report.operational_state == operational_status)
    if category: query = query.filter(Report.category == category)
    if not include_demo: query = query.filter(Report.source_type != "demo")
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(or_(Report.report_number.ilike(like), Report.location_name.ilike(like), Report.description.ilike(like), Report.district.ilike(like)))
    total = query.count()
    rows = query.order_by(Report.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"data": [_with_assignment(db, row) for row in rows], "pagination": {"page": page, "page_size": page_size, "total": total, "total_pages": math.ceil(total / page_size) if total else 0}}


def _with_assignment(db: Session, row: Report) -> dict:
    data = report_record(row, include_coordinates=True)
    assignment = db.query(IncidentAssignment).filter_by(report_id=row.id, active=True).order_by(IncidentAssignment.created_at.desc()).first()
    data["assigned_team"] = assignment.team if assignment else None
    return data


@router.get("/reports/{report_id}")
def authority_report(report_id: UUID, _actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    row = db.get(Report, report_id)
    if row is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    history = db.query(ReportStatusHistory).filter_by(report_id=report_id).order_by(ReportStatusHistory.created_at.asc()).all()
    verifications = db.query(VerificationRecord).filter_by(report_id=report_id).order_by(VerificationRecord.created_at.asc()).all()
    assignments = db.query(IncidentAssignment).filter_by(report_id=report_id).order_by(IncidentAssignment.created_at.desc()).all()
    notes = db.query(IncidentNote).filter_by(report_id=report_id).order_by(IncidentNote.created_at.desc()).all()
    return {
        "data": _with_assignment(db, row),
        "history": [{"id": str(i.id), "dimension": i.dimension, "previous_status": i.previous_status, "new_status": i.new_status, "changed_by": i.changed_by, "actor_type": i.actor_type, "reason": i.reason, "created_at": iso(i.created_at)} for i in history],
        "verification_records": [{"id": str(i.id), "result": i.result, "method": i.method, "reviewer": i.reviewer_id, "notes": i.notes, "evidence_references": i.evidence_references, "confidence": i.confidence, "created_at": iso(i.created_at)} for i in verifications],
        "assignments": [{"id": str(a.id), "team": a.team, "note": a.note, "assigned_by": a.assigned_by, "active": a.active, "created_at": iso(a.created_at)} for a in assignments],
        "notes": [{"id": str(n.id), "author": n.author, "body": n.body, "created_at": iso(n.created_at)} for n in notes],
        "context": _context(db, row),
    }


def _context(db: Session, report: Report) -> dict:
    """Transparent evidence around a report: what is known and what is missing. No composite score."""
    signals, nearby = [], []
    if report.latitude is None:
        signals.append({"id": "location", "label": "Precise location", "state": "missing", "detail": "The reporter did not share coordinates, so nearby evidence cannot be matched."})
    else:
        lat, lon = report.latitude, report.longitude
        created = aware(report.created_at)
        candidates = db.query(Report).filter(Report.id != report.id, Report.latitude.between(lat - 0.1, lat + 0.1), Report.longitude.between(lon - 0.12, lon + 0.12)).all()
        for other in candidates:
            distance = haversine_km(lat, lon, other.latitude, other.longitude)
            if distance <= 10 and abs(aware(other.created_at) - created) <= timedelta(hours=72):
                nearby.append({"id": str(other.id), "report_number": other.report_number, "category": other.category, "verification_state": other.verification_state,
                               "operational_state": other.operational_state, "distance_km": round(distance, 2), "created_at": iso(other.created_at), "source_type": other.source_type})
        nearby.sort(key=lambda item: item["distance_km"])
        verified_nearby = sum(item["verification_state"] == "verified" for item in nearby)
        signals.append({"id": "nearby_reports", "label": "Other reports within 10 km (±72 h)", "state": "available" if nearby else "none_found",
                        "value": len(nearby), "detail": f"{verified_nearby} of them human-verified." if nearby else "No other reports match this area and time window."})
        forecast = db.query(EnvironmentalObservation).filter(EnvironmentalObservation.variable == "precipitation", EnvironmentalObservation.latitude.between(lat - 0.5, lat + 0.5),
                                                             EnvironmentalObservation.longitude.between(lon - 0.5, lon + 0.5)).order_by(EnvironmentalObservation.observation_time.asc()).all()
        if forecast:
            point_distance = haversine_km(lat, lon, forecast[0].latitude, forecast[0].longitude)
            now = datetime.now(timezone.utc)
            upcoming = [f for f in forecast if aware(f.observation_time) >= now - timedelta(hours=1)][:24]
            source = db.get(DataSource, forecast[0].source_id)
            ingested = max(aware(f.ingestion_time) for f in forecast)
            signals.append({"id": "rain_forecast", "label": "Model rainfall forecast, next 24 h", "state": "available" if upcoming else "stale",
                            "value": round(sum(f.value for f in upcoming), 1) if upcoming else None, "unit": "mm",
                            "peak_hourly": round(max(f.value for f in upcoming), 1) if upcoming else None,
                            "series": [{"time": iso(f.observation_time), "value": f.value} for f in upcoming],
                            "detail": f"Weather-model forecast from {source.provider if source else 'an unknown source'} for a grid point {point_distance:.0f} km away, ingested {ingested:%d %b %H:%M} UTC. A forecast, not a measurement.",
                            "source": source.attribution if source else None})
        else:
            signals.append({"id": "rain_forecast", "label": "Model rainfall forecast", "state": "missing", "detail": "No forecast has been ingested within ~50 km. Run ingestion for this area from Data sources."})
    signals.append({"id": "river_gauge", "label": "River gauge levels (CWC / DHM Nepal)", "state": "not_connected", "detail": "No river-gauge feed is integrated yet."})
    signals.append({"id": "official_alerts", "label": "Official warnings (IMD / NDMA / DHM)", "state": "not_connected", "detail": "No official warning feed is integrated yet."})
    signals.append({"id": "terrain", "label": "Terrain, slope and drainage", "state": "not_connected", "detail": "No elevation model is loaded."})
    from app.services.similarity import similar
    window = aware(report.created_at) - timedelta(days=7)
    pool = [o for o in db.query(Report).filter(Report.id != report.id).all() if aware(o.created_at) >= window]
    def dist(o):
        if None in (report.latitude, report.longitude, o.latitude, o.longitude): return None
        return haversine_km(report.latitude, report.longitude, o.latitude, o.longitude)
    suggestions = similar(report, pool, dist, lambda r: aware(r.created_at))
    return {"signals": signals, "nearby_reports": nearby[:20], "similar_reports": suggestions,
            "note": "These signals support human judgement. JALDRISHTI does not compute a risk score."}


class AssignRequest(BaseModel):
    team: str = Field(min_length=2, max_length=160)
    note: str = Field(default="", max_length=2000)


class NoteRequest(BaseModel):
    body: str = Field(min_length=2, max_length=4000)


@router.post("/incidents/{report_id}/assign")
def assign(report_id: UUID, payload: AssignRequest, actor: Actor = Depends(require_coordinator), db: Session = Depends(get_db)):
    if db.get(Report, report_id) is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    db.query(IncidentAssignment).filter_by(report_id=report_id, active=True).update({"active": False})
    assignment = IncidentAssignment(report_id=report_id, team=payload.team.strip(), note=payload.note.strip(), assigned_by=actor.name)
    db.add(assignment)
    audit.record(db, actor, "incident.assigned", "report", report_id, team=assignment.team)
    db.commit()
    return {"data": {"id": str(assignment.id), "team": assignment.team, "note": assignment.note, "assigned_by": assignment.assigned_by, "created_at": iso(assignment.created_at)},
            "notice": "Recorded in JALDRISHTI only. No external dispatch system is connected."}


@router.post("/incidents/{report_id}/notes")
def add_note(report_id: UUID, payload: NoteRequest, actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    if db.get(Report, report_id) is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    note = IncidentNote(report_id=report_id, author=actor.name, body=payload.body.strip())
    db.add(note)
    audit.record(db, actor, "incident.note_added", "report", report_id)
    db.commit()
    return {"data": {"id": str(note.id), "author": note.author, "body": note.body, "created_at": iso(note.created_at)}}


@router.get("/audit")
def audit_log(limit: int = Query(100, ge=1, le=500), entity_id: str | None = None, _actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    query = db.query(AuditLog)
    if entity_id: query = query.filter(AuditLog.entity_id == entity_id)
    rows = query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return {"data": [{"id": str(r.id), "actor": r.actor_name, "role": r.actor_role, "action": r.action, "entity_type": r.entity_type, "entity_id": r.entity_id, "details": r.details, "created_at": iso(r.created_at)} for r in rows]}
