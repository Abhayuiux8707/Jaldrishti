from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Alert

router = APIRouter(prefix="/alerts", tags=["alerts"])


def _aware(dt):
    return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def serialize_alert(alert: Alert):
    meta = alert.metadata_json or {}
    return {"id": str(alert.id), "category": alert.category, "severity": alert.severity, "title": alert.title, "description": alert.description,
            "origin_type": alert.origin_type, "issued_at": _aware(alert.issued_at).isoformat(), "valid_from": _aware(alert.valid_from).isoformat(),
            "valid_until": _aware(alert.valid_until).isoformat() if alert.valid_until else None, "state": effective_state(alert), "source_reference": alert.source_reference,
            "district": meta.get("district"), "issuer": meta.get("issuer"), "issued_by": meta.get("issued_by"), "actions": meta.get("actions", []),
            "demo": bool(meta.get("demo")), "ended_by": meta.get("ended_by"), "end_reason": meta.get("end_reason")}


def effective_state(alert: Alert) -> str:
    if alert.state == "active" and alert.valid_until and _aware(alert.valid_until) < datetime.now(timezone.utc):
        return "expired"
    return alert.state


_serialize = serialize_alert


@router.get("")
def alerts(category: str | None = None, severity: str | None = None, west: float | None = None, south: float | None = None, east: float | None = None, north: float | None = None, db: Session = Depends(get_db)):
    q = db.query(Alert)
    if category: q = q.filter(Alert.category == category)
    if severity: q = q.filter(Alert.severity == severity)
    if all(v is not None for v in (west, south, east, north)):
        q = q.filter(Alert.state == "active")
        if db.bind.dialect.name == "postgresql":
            from sqlalchemy import func
            q = q.filter(func.ST_Intersects(Alert.boundary, func.ST_MakeEnvelope(west, south, east, north, 4326)))
    return {"data": [_serialize(row) for row in q.order_by(Alert.issued_at.desc()).limit(200).all()], "state": "available" if q.count() else "not_configured"}


@router.get("/active")
def active(district: str | None = None, db: Session = Depends(get_db)):
    rows = [a for a in db.query(Alert).filter(Alert.state == "active").order_by(Alert.issued_at.desc()).limit(200).all() if effective_state(a) == "active"]
    if district:
        rows = [a for a in rows if (a.metadata_json or {}).get("district") in (None, district)]
    return {"data": [_serialize(row) for row in rows], "state": "available", "feeds": {"district_officials": "connected", "national_warnings": "not_connected"}}


@router.get("/area")
def area(west: float, south: float, east: float, north: float, db: Session = Depends(get_db)):
    return alerts(west=west, south=south, east=east, north=north, db=db)


@router.get("/{alert_id}")
def get_alert(alert_id: UUID, db: Session = Depends(get_db)):
    row = db.get(Alert, alert_id)
    if not row: raise HTTPException(404, detail={"code":"alert_not_found","message":"Alert not found."})
    return {"data":_serialize(row)}
