import math
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Response, status
from geoalchemy2 import Geography
from sqlalchemy import cast, func, or_, select
from sqlalchemy.orm import Session

from app.core.security import Actor, require_authority, require_coordinator
from app.services import audit
from app.db.session import get_db
from app.models import Report, ReportStatusHistory, VerificationRecord
from app.schemas import HistoryOut, ReportCreate, ReportOut, ReportPatch, StatusChange, VerificationCreate
from app.services.reports import change_status, create_report

router = APIRouter(prefix="/reports", tags=["reports"])


def report_record(report: Report, include_coordinates: bool = False) -> dict:
    data = ReportOut.model_validate(report).model_dump(mode="json")
    if not include_coordinates:
        data["latitude"] = data["longitude"] = None
        if report.location_precision not in {"area_label", "unknown"}:
            data["location_name"] = f"Near {report.district}" if report.district else "Approximate location"
    return data


def _bbox_filter(query, db: Session, west: float, south: float, east: float, north: float):
    if db.bind.dialect.name == "postgresql":
        envelope = cast(func.ST_MakeEnvelope(west, south, east, north, 4326), Geography("POLYGON", srid=4326))
        return query.filter(func.ST_Intersects(Report.location, envelope))
    return query.filter(Report.longitude.between(west, east), Report.latitude.between(south, north))


@router.post("", status_code=201, responses={200: {"description": "Idempotent replay returned the original receipt"}})
def submit_report(payload: ReportCreate, response: Response, idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"), db: Session = Depends(get_db)):
    report, created = create_report(db, payload, idempotency_key)
    if not created:
        response.status_code = status.HTTP_200_OK
    return {"data": report_record(report), "receipt": {"state": "received", "report_number": report.report_number, "persisted": True}}


@router.get("")
def list_reports(
    category: str | None = None, verification_status: str | None = None, operational_status: str | None = None,
    district: str | None = None, area: str | None = None, since: datetime | None = None, until: datetime | None = None,
    west: float | None = Query(default=None, ge=-180, le=180), south: float | None = Query(default=None, ge=-90, le=90),
    east: float | None = Query(default=None, ge=-180, le=180), north: float | None = Query(default=None, ge=-90, le=90),
    latitude: float | None = Query(default=None, ge=-90, le=90), longitude: float | None = Query(default=None, ge=-180, le=180),
    radius_meters: int = Query(default=5000, ge=1, le=100000), page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100), sort: str = Query(default="newest", pattern="^(newest|oldest)$"),
    db: Session = Depends(get_db),
):
    query = db.query(Report)
    if category: query = query.filter(Report.category == category)
    if verification_status: query = query.filter(Report.verification_state == verification_status)
    if operational_status: query = query.filter(Report.operational_state == operational_status)
    if district: query = query.filter(Report.district.ilike(f"%{district}%"))
    if area:
        parts = [part.strip() for part in area.split(",", maxsplit=1)]
        area_filters = [Report.location_name.ilike(f"%{area}%")]
        if parts[0]:
            area_filters.append(Report.district.ilike(f"%{parts[0]}%"))
        if len(parts) == 2 and parts[1]:
            area_filters.append(Report.state_or_region.ilike(f"%{parts[1]}%"))
        query = query.filter(or_(*area_filters))
    if since: query = query.filter(Report.created_at >= since)
    if until: query = query.filter(Report.created_at <= until)
    bbox_values = (west, south, east, north)
    if any(value is not None for value in bbox_values):
        if any(value is None for value in bbox_values) or west >= east or south >= north:
            raise HTTPException(422, detail={"code": "invalid_bbox", "message": "Provide west, south, east and north with west < east and south < north."})
        query = _bbox_filter(query, db, west, south, east, north)
    if (latitude is None) != (longitude is None):
        raise HTTPException(422, detail={"code": "invalid_nearby_point", "message": "Latitude and longitude must be provided together."})
    if latitude is not None:
        if db.bind.dialect.name == "postgresql":
            point = cast(func.ST_SetSRID(func.ST_MakePoint(longitude, latitude), 4326), Geography("POINT", srid=4326))
            query = query.filter(func.ST_DWithin(Report.location, point, radius_meters))
        else:
            # Tests and lightweight local mode use a bounding approximation; production uses PostGIS ST_DWithin.
            lat_delta = radius_meters / 111_000
            lon_delta = radius_meters / max(1_000, 111_000 * math.cos(math.radians(latitude)))
            query = query.filter(Report.latitude.between(latitude-lat_delta, latitude+lat_delta), Report.longitude.between(longitude-lon_delta, longitude+lon_delta))
    total = query.count()
    ordering = Report.created_at.asc() if sort == "oldest" else Report.created_at.desc()
    records = query.order_by(ordering).offset((page-1)*page_size).limit(page_size).all()
    return {"data": [report_record(item) for item in records], "pagination": {"page": page, "page_size": page_size, "total": total, "total_pages": math.ceil(total/page_size) if total else 0}}


@router.get("/{report_id}")
def get_report(report_id: UUID, db: Session = Depends(get_db)):
    report = db.get(Report, report_id)
    if report is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    return {"data": report_record(report)}


@router.patch("/{report_id}")
def patch_report(report_id: UUID, payload: ReportPatch, db: Session = Depends(get_db), actor: Actor = Depends(require_coordinator)):
    report = db.get(Report, report_id)
    if report is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    changes = payload.model_dump(exclude_unset=True, mode="json")
    for key, value in payload.model_dump(exclude_unset=True).items(): setattr(report, key, value)
    audit.record(db, actor, "report.edited", "report", report.id, fields=sorted(changes))
    db.commit(); db.refresh(report)
    return {"data": report_record(report, include_coordinates=True)}


@router.get("/{report_id}/history")
def report_history(report_id: UUID, db: Session = Depends(get_db)):
    if db.get(Report, report_id) is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    rows = db.query(ReportStatusHistory).filter_by(report_id=report_id).order_by(ReportStatusHistory.created_at.asc()).all()
    history = [HistoryOut.model_validate(row).model_dump(mode="json") for row in rows]
    for item in history: item["changed_by"] = "system" if item["actor_type"] == "system" else "authority reviewer"
    return {"data": history}


@router.post("/{report_id}/status")
def update_report_status(report_id: UUID, payload: StatusChange, db: Session = Depends(get_db), actor: Actor = Depends(require_coordinator)):
    report = db.get(Report, report_id)
    if report is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    if payload.dimension != "operational":
        raise HTTPException(403, detail={"code": "use_verification_workflow", "message": "Verification state changes must use the attributable verification endpoint."})
    previous = report.operational_state
    audit.record(db, actor, "report.operational_status_changed", "report", report.id, previous=previous, new=payload.new_status, reason=payload.reason)
    report = change_status(db, report, payload.dimension, payload.new_status, payload.reason, actor.name)
    return {"data": report_record(report, include_coordinates=True)}


@router.post("/{report_id}/verification")
def verify_report(report_id: UUID, payload: VerificationCreate, db: Session = Depends(get_db), actor: Actor = Depends(require_authority)):
    report = db.get(Report, report_id)
    if report is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    audit.record(db, actor, "report.verification_recorded", "report", report.id, previous=report.verification_state, result=payload.result, method=payload.method, reason=payload.reason)
    if report.verification_state != payload.result:
        change_status(db, report, "verification", payload.result, payload.reason, actor.name)
    record = VerificationRecord(report_id=report.id, result=payload.result, method=payload.method, reviewer_id=actor.name, notes=payload.notes, evidence_references=payload.evidence_references, confidence=payload.confidence)
    db.add(record); db.commit(); db.refresh(record); db.refresh(report)
    return {"data": {"id": str(record.id), "report_id": str(report.id), "result": record.result, "method": record.method, "reviewer_id": record.reviewer_id, "notes": record.notes, "evidence_references": record.evidence_references, "confidence": record.confidence, "created_at": record.created_at.isoformat()}}


@router.get("/{report_id}/verification")
def get_verifications(report_id: UUID, db: Session = Depends(get_db), _actor: Actor = Depends(require_authority)):
    if db.get(Report, report_id) is None: raise HTTPException(404, detail={"code": "report_not_found", "message": "Report not found."})
    records = db.query(VerificationRecord).filter_by(report_id=report_id).order_by(VerificationRecord.created_at.asc()).all()
    return {"data": [{"id": str(row.id), "result": row.result, "method": row.method, "reviewer_id": row.reviewer_id, "notes": row.notes, "evidence_references": row.evidence_references, "confidence": row.confidence, "created_at": row.created_at.isoformat()} for row in records]}
