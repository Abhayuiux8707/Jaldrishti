from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.v1.reports import report_record
from app.core.security import require_authority
from app.db.session import get_db
from app.models import Report, ReportStatusHistory, VerificationRecord

router = APIRouter(prefix="/authority/reports", tags=["authority review"])


@router.get("")
def authority_reports(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200), verification_status: str | None = None, _actor: str = Depends(require_authority), db: Session = Depends(get_db)):
    query = db.query(Report)
    if verification_status: query = query.filter(Report.verification_state == verification_status)
    total = query.count()
    rows = query.order_by(Report.created_at.desc()).offset((page-1)*page_size).limit(page_size).all()
    return {"data": [report_record(row, include_coordinates=True) for row in rows], "pagination": {"page": page, "page_size": page_size, "total": total}}


@router.get("/{report_id}")
def authority_report(report_id: UUID, _actor: str = Depends(require_authority), db: Session = Depends(get_db)):
    row = db.get(Report, report_id)
    if row is None: raise HTTPException(404, detail={"code":"report_not_found","message":"Report not found."})
    history = db.query(ReportStatusHistory).filter_by(report_id=report_id).order_by(ReportStatusHistory.created_at.asc()).all()
    verifications = db.query(VerificationRecord).filter_by(report_id=report_id).order_by(VerificationRecord.created_at.asc()).all()
    return {"data": report_record(row, include_coordinates=True), "history": [{"id":str(item.id),"dimension":item.dimension,"previous_status":item.previous_status,"new_status":item.new_status,"changed_by":item.changed_by,"actor_type":item.actor_type,"reason":item.reason,"created_at":item.created_at.isoformat()} for item in history], "verification_records": [{"id":str(item.id),"result":item.result,"method":item.method,"reviewer_id":item.reviewer_id,"notes":item.notes,"evidence_references":item.evidence_references,"confidence":item.confidence,"created_at":item.created_at.isoformat()} for item in verifications]}
