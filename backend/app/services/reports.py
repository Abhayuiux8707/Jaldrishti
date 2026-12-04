import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from geoalchemy2.elements import WKTElement
from sqlalchemy.orm import Session

from app.models import Report, ReportStatusHistory
from app.schemas import ReportCreate

CATEGORY_LABELS = {
    "flooding": "Flooding", "flash-flood": "Flash flood", "rising-water": "Rising water",
    "landslide": "Related slope or debris hazard", "blocked-road": "Flood-related road obstruction",
    "infrastructure": "Flood-related infrastructure damage", "heavy-rainfall-impact": "Heavy rainfall impact", "other": "Other",
}
TRANSITIONS = {
    "verification": {
        "unverified": {"under_review"}, "under_review": {"verified", "rejected", "needs_more_information", "duplicate"},
        "needs_more_information": {"under_review", "rejected"}, "duplicate": {"under_review"},
        "verified": {"under_review"}, "rejected": {"under_review"},
    },
    "operational": {
        "new": {"acknowledged", "monitoring", "response_initiated"}, "acknowledged": {"monitoring", "response_initiated", "closed"},
        "monitoring": {"response_initiated", "resolved", "closed"}, "response_initiated": {"monitoring", "resolved"},
        "resolved": {"monitoring", "closed"}, "closed": {"monitoring"},
    },
}


def build_point(latitude: float, longitude: float):
    return WKTElement(f"POINT({longitude} {latitude})", srid=4326)


def create_report(db: Session, payload: ReportCreate, idempotency_key: str | None = None) -> tuple[Report, bool]:
    if idempotency_key:
        existing = db.query(Report).filter(Report.idempotency_key == idempotency_key).first()
        if existing:
            same = existing.category == payload.category and existing.description == payload.description and existing.location_name == payload.location_name
            if not same:
                raise HTTPException(status_code=409, detail={"code": "idempotency_conflict", "message": "This idempotency key was already used for a different report."})
            return existing, False
    now = datetime.now(timezone.utc)
    label = CATEGORY_LABELS[payload.category]
    report = Report(
        report_number=f"JDR-{now:%y%m%d}-{uuid.uuid4().hex[:6].upper()}", category=payload.category,
        title=payload.title or label, description=payload.description, location_name=payload.location_name,
        location_precision=payload.location_precision, location_source=payload.location_source,
        latitude=payload.latitude, longitude=payload.longitude,
        location=(build_point(payload.latitude, payload.longitude) if db.bind.dialect.name == "postgresql" else f"POINT({payload.longitude} {payload.latitude})") if payload.latitude is not None else None,
        location_accuracy_meters=payload.location_accuracy_meters, district=payload.district,
        state_or_region=payload.state_or_region, country_code=payload.country_code.upper(),
        observed_at=payload.observed_at, reporter_severity=payload.reporter_severity,
        severity_assessor="reporter" if payload.reporter_severity else None,
        delivery_state="received", verification_state="unverified", operational_state="new",
        source_type="community", idempotency_key=idempotency_key,
    )
    db.add(report)
    db.flush()
    db.add(ReportStatusHistory(report_id=report.id, dimension="delivery", previous_status=None, new_status="received", changed_by="system", actor_type="system", reason="Report validated and persisted by the API."))
    db.commit()
    db.refresh(report)
    return report, True


def change_status(db: Session, report: Report, dimension: str, target: str, reason: str, actor: str) -> Report:
    if dimension not in TRANSITIONS:
        raise HTTPException(422, detail={"code": "invalid_dimension", "message": "Status dimension is not changeable through this endpoint."})
    field = "verification_state" if dimension == "verification" else "operational_state"
    previous = getattr(report, field)
    if target not in TRANSITIONS[dimension].get(previous, set()):
        raise HTTPException(409, detail={"code": "invalid_transition", "message": f"Transition {previous} → {target} is not allowed for {dimension}."})
    setattr(report, field, target)
    report.updated_at = datetime.now(timezone.utc)
    db.add(ReportStatusHistory(report_id=report.id, dimension=dimension, previous_status=previous, new_status=target, changed_by=actor, actor_type="authority", reason=reason))
    db.commit()
    db.refresh(report)
    return report
