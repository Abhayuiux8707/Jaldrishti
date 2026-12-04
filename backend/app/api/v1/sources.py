from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import require_authority
from app.db.session import get_db
from app.ingestion.runner import get_or_create_source, ingest_open_meteo
from app.models import DataSource, IngestionRun
from app.services.freshness import freshness_state

router=APIRouter(prefix="/sources",tags=["data sources"])


class IngestRequest(BaseModel):
    latitude: float=Field(ge=-90,le=90)
    longitude: float=Field(ge=-180,le=180)


@router.get("")
def source_health(db: Session=Depends(get_db)):
    get_or_create_source(db)
    rows=db.query(DataSource).order_by(DataSource.name).all()
    return {"data":[{"id":str(s.id),"slug":s.slug,"name":s.name,"provider":s.provider,"source_type":s.source_type,"data_types":s.data_types,"geographic_coverage":s.geographic_coverage,"update_frequency_minutes":s.update_frequency_minutes,"licence_reference":s.licence_reference,"attribution":s.attribution,"enabled":s.enabled,"health_state":s.health_state,"freshness_threshold_state":freshness_state(s.last_success_at,s.update_frequency_minutes),"last_attempt_at":s.last_attempt_at.isoformat() if s.last_attempt_at else None,"last_success_at":s.last_success_at.isoformat() if s.last_success_at else None,"last_failed_at":s.last_failed_at.isoformat() if s.last_failed_at else None,"consecutive_failures":s.consecutive_failures,"last_failure_reason":s.last_failure_reason} for s in rows]}


@router.get("/{source_id}/runs")
def source_runs(source_id: UUID,limit: int=50,db: Session=Depends(get_db),_actor=Depends(require_authority)):
    if not db.get(DataSource,source_id):raise HTTPException(404,detail={"code":"source_not_found","message":"Data source not found."})
    rows=db.query(IngestionRun).filter_by(source_id=source_id).order_by(IngestionRun.started_at.desc()).limit(min(max(limit,1),200)).all()
    return {"data":[{"id":str(r.id),"status":r.status,"started_at":r.started_at.isoformat(),"finished_at":r.finished_at.isoformat() if r.finished_at else None,"records_fetched":r.records_fetched,"records_accepted":r.records_accepted,"records_rejected":r.records_rejected,"records_inserted":r.records_inserted,"records_updated":r.records_updated,"error_details":r.error_details,"retry_count":r.retry_count,"response_metadata":r.response_metadata,"processing_version":r.processing_version} for r in rows]}


@router.post("/{source_id}/ingest")
async def trigger_ingestion(source_id: UUID,payload: IngestRequest,db: Session=Depends(get_db),_actor=Depends(require_authority)):
    source=db.get(DataSource,source_id)
    if not source:raise HTTPException(404,detail={"code":"source_not_found","message":"Data source not found."})
    if source.slug!="open-meteo-forecast":raise HTTPException(409,detail={"code":"adapter_unavailable","message":"No ingestion adapter is registered for this source."})
    try:return {"data":await ingest_open_meteo(db,payload.latitude,payload.longitude)}
    except Exception as exc:
        raise HTTPException(503,detail={"code":"source_unavailable","message":"The source request failed. Check the source health record for the failure time."}) from exc
