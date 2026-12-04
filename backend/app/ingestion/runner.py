from datetime import datetime, timezone

from geoalchemy2.elements import WKTElement
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ingestion.open_meteo import OpenMeteoForecastAdapter
from app.models import DataSource, EnvironmentalObservation, IngestionRun


def get_or_create_source(db: Session, adapter=OpenMeteoForecastAdapter()):
    source = db.query(DataSource).filter_by(slug=adapter.slug).first()
    if source:
        # Keep an existing local/deployed source record aligned with adapter metadata on startup.
        source.name = adapter.name
        source.provider = adapter.provider
        source.endpoint = adapter.endpoint
        source.data_types = ["precipitation_forecast", "temperature_forecast", "wind_forecast"]
        source.licence_reference = adapter.licence
        source.attribution = adapter.attribution
        source.update_frequency_minutes = adapter.update_frequency_minutes
        db.commit()
        return source
    source = DataSource(slug=adapter.slug,name=adapter.name,provider=adapter.provider,source_type="weather_forecast",endpoint=adapter.endpoint,data_types=["precipitation_forecast","temperature_forecast","wind_forecast"],geographic_coverage="Global model coverage; location-specific query",update_frequency_minutes=None,licence_reference=adapter.licence,attribution=adapter.attribution,health_state="not_configured",configuration={"authentication":"none for non-commercial public API","forecast_days":2,"freshness":"unknown until best-match model availability is resolved"})
    db.add(source); db.commit(); db.refresh(source)
    return source


async def ingest_open_meteo(db: Session, latitude: float, longitude: float):
    adapter=OpenMeteoForecastAdapter()
    source=get_or_create_source(db,adapter)
    now=datetime.now(timezone.utc)
    source.last_attempt_at=now
    run=IngestionRun(source_id=source.id,status="running",started_at=now,processing_version="1")
    db.add(run); db.commit(); db.refresh(run)
    try:
        points, response_metadata=await adapter.fetch(latitude,longitude)
        inserted=updated=0
        for point in points:
            row=db.query(EnvironmentalObservation).filter_by(source_id=source.id,source_record_id=point.source_record_id).first()
            if row:
                row.value=point.value; row.unit=point.unit; row.ingestion_time=datetime.now(timezone.utc); row.quality_flag="accepted"
                updated+=1
            else:
                spatial_point=WKTElement(f"POINT({point.longitude} {point.latitude})",srid=4326) if db.bind.dialect.name=="postgresql" else f"POINT({point.longitude} {point.latitude})"
                row=EnvironmentalObservation(source_id=source.id,observation_type="forecast",variable=point.variable,value=point.value,unit=point.unit,observation_time=point.valid_at,ingestion_time=datetime.now(timezone.utc),location=spatial_point,latitude=point.latitude,longitude=point.longitude,quality_flag="accepted",source_record_id=point.source_record_id,processing_version="1",metadata_json={"provider":"Open-Meteo","data_kind":"model_forecast","not_an_observation":True})
                db.add(row); inserted+=1
        run.records_fetched=len(points)+response_metadata.get("rejected_values",0)
        run.records_accepted=len(points); run.records_rejected=response_metadata.get("rejected_values",0)
        run.records_inserted=inserted; run.records_updated=updated; run.response_metadata=response_metadata; run.retry_count=response_metadata.get("retries",0)
        run.status="partial_success" if run.records_rejected else "successful"
        source.health_state="healthy"; source.last_success_at=datetime.now(timezone.utc); source.consecutive_failures=0; source.last_failure_reason=None
        run.finished_at=datetime.now(timezone.utc)
        db.commit()
        return {"run_id":str(run.id),"status":run.status,"records_fetched":run.records_fetched,"records_accepted":run.records_accepted,"records_rejected":run.records_rejected,"records_inserted":inserted,"records_updated":updated,"source":source.slug}
    except Exception as exc:
        db.rollback()
        source=db.query(DataSource).filter_by(slug=adapter.slug).first()
        run=db.get(IngestionRun,run.id)
        source.health_state="unavailable"; source.last_failed_at=datetime.now(timezone.utc); source.consecutive_failures+=1; source.last_failure_reason=type(exc).__name__
        run.status="failed"; run.error_details=f"{type(exc).__name__}: {str(exc)[:500]}"; run.finished_at=datetime.now(timezone.utc); run.retry_count=getattr(exc,"retries",0)
        db.commit()
        raise
