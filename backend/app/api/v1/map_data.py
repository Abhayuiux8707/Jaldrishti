from fastapi import APIRouter, Depends, HTTPException, Query
from geoalchemy2 import Geography
from sqlalchemy import cast, func
from sqlalchemy.orm import Session
from uuid import UUID

from app.db.session import get_db
from app.models import Alert, EnvironmentalObservation, GeographicFeature, Report

router = APIRouter(tags=["map and locations"])


def _bounds(west, south, east, north):
    if west >= east or south >= north: raise HTTPException(422, detail={"code":"invalid_bbox","message":"west must be less than east and south must be less than north."})


@router.get("/locations/search")
def search_locations(q: str = Query(..., min_length=2, max_length=120), limit: int = Query(10, ge=1, le=50), db: Session = Depends(get_db)):
    rows = db.query(GeographicFeature).filter(GeographicFeature.name.ilike(f"%{q}%")).limit(limit).all()
    return {"data":[{"id":str(row.id),"name":row.name,"kind":row.kind,"country_code":row.country_code} for row in rows],"state":"available" if rows else "not_configured"}


@router.get("/locations/{location_id}")
def get_location(location_id: UUID, db: Session = Depends(get_db)):
    row = db.query(GeographicFeature).filter(GeographicFeature.id == location_id).first()
    if not row: raise HTTPException(404, detail={"code":"location_not_found","message":"No imported geographic feature matches this ID."})
    return {"data":{"id":str(row.id),"name":row.name,"kind":row.kind,"country_code":row.country_code,"external_id":row.external_id}}


@router.get("/map/layers")
def map_layers(db: Session = Depends(get_db)):
    report_count = db.query(Report).filter(Report.latitude.is_not(None)).count()
    return {"data":[
        {"id":"community-reports","title":"Community reports","type":"geojson","available":report_count>0,"provenance":"community","verification":"states are shown separately"},
        {"id":"official-alerts","title":"Official alerts","type":"geojson","available":db.query(Alert).filter(Alert.origin_type=="official").count()>0,"provenance":"official source; none configured"},
        {"id":"environmental-forecasts","title":"Environmental forecasts","type":"geojson","available":db.query(EnvironmentalObservation).count()>0,"provenance":"model forecast; not a ground observation"},
        {"id":"administrative-boundaries","title":"Administrative boundaries","type":"geojson","available":db.query(GeographicFeature).count()>0,"provenance":"imported geographic dataset; none bundled"},
    ]}


@router.get("/map/features")
def map_features(west: float=Query(...,ge=-180,le=180), south: float=Query(...,ge=-90,le=90), east: float=Query(...,ge=-180,le=180), north: float=Query(...,ge=-90,le=90), layer: str=Query("community-reports",pattern="^(community-reports|official-alerts|environmental-forecasts|administrative-boundaries)$"), limit: int=Query(500,ge=1,le=1000), db: Session=Depends(get_db)):
    _bounds(west,south,east,north)
    features=[]
    if layer=="community-reports":
        q=db.query(Report).filter(Report.latitude.is_not(None),Report.longitude.is_not(None))
        if db.bind.dialect.name=="postgresql":
            envelope=cast(func.ST_MakeEnvelope(west,south,east,north,4326), Geography("POLYGON",srid=4326))
            q=q.filter(func.ST_Intersects(Report.location,envelope))
        else:q=q.filter(Report.longitude.between(west,east),Report.latitude.between(south,north))
        for row in q.order_by(Report.created_at.desc()).limit(limit).all():
            # Public map output rounds exact coordinates to ~100 m to reduce reporter exposure.
            features.append({"type":"Feature","id":str(row.id),"geometry":{"type":"Point","coordinates":[round(row.longitude,3),round(row.latitude,3)]},"properties":{"feature_type":"community_report","report_number":row.report_number,"category":row.category,"title":row.title,"delivery_state":row.delivery_state,"verification_state":row.verification_state,"operational_state":row.operational_state,"created_at":row.created_at.isoformat(),"source_type":row.source_type}})
    elif layer=="official-alerts":
        q=db.query(Alert).filter(Alert.origin_type=="official",Alert.boundary.is_not(None))
        if db.bind.dialect.name=="postgresql":q=q.filter(func.ST_Intersects(Alert.boundary,func.ST_MakeEnvelope(west,south,east,north,4326)))
        for row in q.limit(limit).all():
            from geoalchemy2.shape import to_shape
            features.append({"type":"Feature","id":str(row.id),"geometry":to_shape(row.boundary).__geo_interface__,"properties":{"feature_type":"official_alert","category":row.category,"severity":row.severity,"title":row.title,"source_reference":row.source_reference,"issued_at":row.issued_at.isoformat()}})
    elif layer=="environmental-forecasts":
        q=db.query(EnvironmentalObservation).filter(EnvironmentalObservation.latitude.between(south,north),EnvironmentalObservation.longitude.between(west,east))
        if db.bind.dialect.name=="postgresql":
            envelope=cast(func.ST_MakeEnvelope(west,south,east,north,4326), Geography("POLYGON",srid=4326))
            q=q.filter(func.ST_Intersects(EnvironmentalObservation.location,envelope))
        for row in q.order_by(EnvironmentalObservation.observation_time.desc()).limit(limit).all():
            features.append({"type":"Feature","id":str(row.id),"geometry":{"type":"Point","coordinates":[round(row.longitude,3),round(row.latitude,3)]},"properties":{"feature_type":"environmental_forecast","variable":row.variable,"value":row.value,"unit":row.unit,"valid_at":row.observation_time.isoformat(),"ingested_at":row.ingestion_time.isoformat(),"quality":row.quality_flag}})
    elif layer=="administrative-boundaries" and db.bind.dialect.name=="postgresql":
        q=db.query(GeographicFeature).filter(GeographicFeature.geometry.is_not(None),func.ST_Intersects(GeographicFeature.geometry,func.ST_MakeEnvelope(west,south,east,north,4326))).limit(limit)
        from geoalchemy2.shape import to_shape
        for row in q.all():features.append({"type":"Feature","id":str(row.id),"geometry":to_shape(row.geometry).__geo_interface__,"properties":{"feature_type":row.kind,"name":row.name,"country_code":row.country_code}})
    return {"type":"FeatureCollection","features":features,"metadata":{"layer":layer,"state":"available" if features else "no_features_in_area","source":"JALDRISHTI database","returned":len(features)}}


@router.get("/map/summary")
def map_summary(west: float=Query(...,ge=-180,le=180),south: float=Query(...,ge=-90,le=90),east: float=Query(...,ge=-180,le=180),north: float=Query(...,ge=-90,le=90),db: Session=Depends(get_db)):
    _bounds(west,south,east,north)
    if db.bind.dialect.name=="postgresql":
        envelope=cast(func.ST_MakeEnvelope(west,south,east,north,4326), Geography("POLYGON",srid=4326))
        report_query=db.query(Report).filter(Report.location.is_not(None),func.ST_Intersects(Report.location,envelope))
        env_query=db.query(EnvironmentalObservation).filter(EnvironmentalObservation.location.is_not(None),func.ST_Intersects(EnvironmentalObservation.location,envelope))
        alert_query=db.query(Alert).filter(Alert.boundary.is_not(None),func.ST_Intersects(Alert.boundary,func.ST_MakeEnvelope(west,south,east,north,4326)))
        boundary_query=db.query(GeographicFeature).filter(GeographicFeature.geometry.is_not(None),func.ST_Intersects(GeographicFeature.geometry,func.ST_MakeEnvelope(west,south,east,north,4326)))
    else:
        report_query=db.query(Report).filter(Report.latitude.is_not(None),Report.longitude.is_not(None),Report.longitude.between(west,east),Report.latitude.between(south,north))
        env_query=db.query(EnvironmentalObservation).filter(EnvironmentalObservation.latitude.between(south,north),EnvironmentalObservation.longitude.between(west,east))
        alert_query=db.query(Alert).filter(False)
        boundary_query=db.query(GeographicFeature).filter(False)
    counts={"community_reports":report_query.count(),"official_alerts":alert_query.count(),"environmental_forecast_points":env_query.count(),"administrative_features":boundary_query.count()}
    return {"data":counts,"state":"available" if any(counts.values()) else "no_features_in_area"}
