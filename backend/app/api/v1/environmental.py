import math
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import cast, func
from sqlalchemy.orm import Session
from geoalchemy2 import Geography

from app.db.session import get_db
from app.models import DataSource, EnvironmentalObservation
from app.schemas import ObservationOut, PageMeta
from app.services.freshness import freshness_state

router = APIRouter(prefix="/environmental-data", tags=["environmental data"])


def _row(db: Session, row: EnvironmentalObservation):
    source = db.get(DataSource, row.source_id)
    return ObservationOut(id=row.id, source=source.name if source else "Unknown source", attribution=source.attribution if source else "Source attribution unavailable", observation_type=row.observation_type, variable=row.variable, value=row.value, unit=row.unit, observation_time=row.observation_time, ingestion_time=row.ingestion_time, freshness=freshness_state(row.ingestion_time, source.update_frequency_minutes if source else None), quality_flag=row.quality_flag, station_id=row.station_id, latitude=row.latitude, longitude=row.longitude).model_dump(mode="json")


def _query(db, observation_type=None, variable=None, source_id=None, station_id=None, since=None, until=None, west=None, south=None, east=None, north=None):
    query = db.query(EnvironmentalObservation)
    if observation_type: query = query.filter(EnvironmentalObservation.observation_type == observation_type)
    if variable: query = query.filter(EnvironmentalObservation.variable == variable)
    if source_id: query = query.filter(EnvironmentalObservation.source_id == source_id)
    if station_id: query = query.filter(EnvironmentalObservation.station_id == station_id)
    if since: query = query.filter(EnvironmentalObservation.observation_time >= since)
    if until: query = query.filter(EnvironmentalObservation.observation_time <= until)
    bounds = [west, south, east, north]
    if any(v is not None for v in bounds):
        if any(v is None for v in bounds) or west >= east or south >= north: raise HTTPException(422, detail={"code":"invalid_bbox","message":"Provide a valid west,south,east,north bounding box."})
        if db.bind.dialect.name == "postgresql":
            envelope = cast(func.ST_MakeEnvelope(west, south, east, north, 4326), Geography("POLYGON", srid=4326))
            query = query.filter(func.ST_Intersects(EnvironmentalObservation.location, envelope))
        else:
            query = query.filter(EnvironmentalObservation.longitude.between(west, east), EnvironmentalObservation.latitude.between(south, north))
    return query


@router.get("")
def observations(observation_type: str | None = None, variable: str | None = None, source_id: UUID | None = None, station_id: str | None = None, since: datetime | None = None, until: datetime | None = None, west: float | None = None, south: float | None = None, east: float | None = None, north: float | None = None, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=500), db: Session = Depends(get_db)):
    q = _query(db, observation_type, variable, source_id, station_id, since, until, west, south, east, north)
    total = q.count(); rows = q.order_by(EnvironmentalObservation.observation_time.desc()).offset((page-1)*page_size).limit(page_size).all()
    state = "available" if total else _empty_query_state(db)
    return {"data": [_row(db, row) for row in rows], "pagination": {"page": page, "page_size": page_size, "total": total, "total_pages": math.ceil(total/page_size) if total else 0}, "query": {"state": state, "source_health": _source_health(db)}}


@router.get("/latest")
def latest(variable: str | None = None, observation_type: str | None = None, latitude: float | None = Query(None, ge=-90, le=90), longitude: float | None = Query(None, ge=-180, le=180), db: Session = Depends(get_db)):
    q = _query(db, observation_type, variable)
    if latitude is not None and longitude is not None:
        if db.bind.dialect.name == "postgresql":
            from geoalchemy2 import Geography
            from sqlalchemy import cast, func
            point = cast(func.ST_SetSRID(func.ST_MakePoint(longitude, latitude), 4326), Geography("POINT", srid=4326))
            q = q.filter(func.ST_DWithin(EnvironmentalObservation.location, point, 50_000))
        else:
            q = q.filter(EnvironmentalObservation.latitude.between(latitude-0.45, latitude+0.45), EnvironmentalObservation.longitude.between(longitude-0.45, longitude+0.45))
    rows = q.order_by(EnvironmentalObservation.observation_time.desc()).limit(100).all()
    return {"data": [_row(db, row) for row in rows], "state": "available" if rows else _empty_query_state(db)}


@router.get("/stations")
def stations(db: Session = Depends(get_db)):
    return {"data": [], "state": "not_configured", "message": "No monitoring-station dataset is configured."}


@router.get("/stations/{station_id}")
def station(station_id: str, db: Session = Depends(get_db)):
    rows = db.query(EnvironmentalObservation).filter_by(station_id=station_id).order_by(EnvironmentalObservation.observation_time.desc()).limit(200).all()
    if not rows: raise HTTPException(404, detail={"code":"station_not_found","message":"No observations exist for this station."})
    return {"data": [_row(db, row) for row in rows]}


@router.get("/series")
def series(variable: str = Query(..., min_length=1, max_length=60), observation_type: str | None = None, station_id: str | None = None, since: datetime | None = None, until: datetime | None = None, latitude: float | None = Query(None, ge=-90, le=90), longitude: float | None = Query(None, ge=-180, le=180), page: int = Query(1, ge=1), page_size: int = Query(500, ge=1, le=2000), db: Session = Depends(get_db)):
    q = _query(db, observation_type, variable, station_id=station_id, since=since, until=until)
    if latitude is not None and longitude is not None: q = q.filter(EnvironmentalObservation.latitude.between(latitude-.5, latitude+.5), EnvironmentalObservation.longitude.between(longitude-.5, longitude+.5))
    total = q.count(); rows = q.order_by(EnvironmentalObservation.observation_time.asc()).offset((page-1)*page_size).limit(page_size).all()
    return {"data": [_row(db, row) for row in rows], "pagination": {"page":page,"page_size":page_size,"total":total,"total_pages":math.ceil(total/page_size) if total else 0}}


@router.get("/area-summary")
def area_summary(west: float = Query(..., ge=-180, le=180), south: float = Query(..., ge=-90, le=90), east: float = Query(..., ge=-180, le=180), north: float = Query(..., ge=-90, le=90), db: Session = Depends(get_db)):
    rows = _query(db, west=west, south=south, east=east, north=north).order_by(EnvironmentalObservation.observation_time.desc()).limit(200).all()
    return {"data": [_row(db, row) for row in rows], "state": "available" if rows else _empty_query_state(db), "area": {"west":west,"south":south,"east":east,"north":north}}


def _source_health(db: Session):
    sources = db.query(DataSource).all()
    if not sources: return "not_configured"
    if any(source.health_state == "unavailable" for source in sources): return "source_unavailable"
    if any(source.health_state == "healthy" for source in sources): return "available"
    if all(source.health_state == "not_configured" for source in sources): return "dataset_not_configured"
    return "source_stale"


def _empty_query_state(db: Session):
    health = _source_health(db)
    if health != "available": return health
    return "no_results" if db.query(EnvironmentalObservation.id).first() else "no_observations"


@router.get("/grid")
def grid(variable: str = Query("precipitation", max_length=60), west: float = Query(..., ge=-180, le=180), south: float = Query(..., ge=-90, le=90), east: float = Query(..., ge=-180, le=180), north: float = Query(..., ge=-90, le=90), hours: int = Query(24, ge=1, le=72), db: Session = Depends(get_db)):
    """Forecast cells inside a box, each with an hourly series from now. Used for the rain map; values stay per source point."""
    from datetime import timedelta, timezone as tz
    now = datetime.now(tz.utc).replace(minute=0, second=0, microsecond=0)
    rows = _query(db, observation_type="forecast", variable=variable, since=now, until=now + timedelta(hours=hours), west=west, south=south, east=east, north=north).order_by(EnvironmentalObservation.observation_time.asc()).all()
    cells: dict = {}
    latest_ingest = None
    for row in rows:
        key = (round(row.latitude, 3), round(row.longitude, 3))
        cell = cells.setdefault(key, {"latitude": row.latitude, "longitude": row.longitude, "series": {}})
        t = row.observation_time if row.observation_time.tzinfo else row.observation_time.replace(tzinfo=tz.utc)
        cell["series"][t.isoformat()] = row.value  # newest ingestion wins for the same hour
        ing = row.ingestion_time if row.ingestion_time.tzinfo else row.ingestion_time.replace(tzinfo=tz.utc)
        latest_ingest = max(latest_ingest, ing) if latest_ingest else ing
    times = sorted({t for c in cells.values() for t in c["series"]})
    source = db.query(DataSource).filter_by(slug="open-meteo-forecast").first()
    return {"data": {"times": times, "cells": [{"latitude": c["latitude"], "longitude": c["longitude"], "values": [c["series"].get(t) for t in times]} for c in cells.values()],
                     "variable": variable, "unit": "mm" if variable == "precipitation" else None, "source": source.name if source else None,
                     "attribution": source.attribution if source else None, "ingested_at": latest_ingest.isoformat() if latest_ingest else None},
            "state": "available" if cells else "no_data"}
