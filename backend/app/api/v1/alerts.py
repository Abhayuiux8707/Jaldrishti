from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Alert

router = APIRouter(prefix="/alerts", tags=["alerts"])


def _serialize(alert: Alert):
    return {"id": str(alert.id), "category": alert.category, "severity": alert.severity, "title": alert.title, "description": alert.description, "origin_type": alert.origin_type, "issued_at": alert.issued_at.isoformat(), "valid_from": alert.valid_from.isoformat(), "valid_until": alert.valid_until.isoformat() if alert.valid_until else None, "state": alert.state, "source_reference": alert.source_reference}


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
def active(db: Session = Depends(get_db)):
    rows = db.query(Alert).filter(Alert.state == "active").order_by(Alert.issued_at.desc()).limit(200).all()
    return {"data": [_serialize(row) for row in rows], "state": "available" if rows else "not_configured"}


@router.get("/area")
def area(west: float, south: float, east: float, north: float, db: Session = Depends(get_db)):
    return alerts(west=west, south=south, east=east, north=north, db=db)


@router.get("/{alert_id}")
def get_alert(alert_id: UUID, db: Session = Depends(get_db)):
    row = db.get(Alert, alert_id)
    if not row: raise HTTPException(404, detail={"code":"alert_not_found","message":"Alert not found."})
    return {"data":_serialize(row)}
