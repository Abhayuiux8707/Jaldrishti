import asyncio
import json
import logging

from app.core.config import settings
from app.db.session import SessionLocal
from app.ingestion.runner import ingest_open_meteo

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger=logging.getLogger("jaldrishti.worker")


async def run_once(locations):
    # Sequential execution avoids overlap; failure at one location does not block the others.
    for item in locations:
        try:
            with SessionLocal() as db:
                result=await ingest_open_meteo(db,float(item["latitude"]),float(item["longitude"]))
                logger.info("ingestion finished",extra={"run_id":result["run_id"],"source":result["source"],"status":result["status"]})
        except Exception as exc:
            logger.error("ingestion failed",extra={"error_type":type(exc).__name__})


async def main():
    if settings.ingest_interval_minutes < 1:
        raise SystemExit("Set INGEST_INTERVAL_MINUTES to a positive value to enable the worker.")
    locations=json.loads(settings.ingest_locations)
    if not isinstance(locations,list) or not all(isinstance(row,dict) and "latitude" in row and "longitude" in row for row in locations):
        raise SystemExit("INGEST_LOCATIONS must be a JSON array of objects containing latitude and longitude.")
    while True:
        await run_once(locations)
        await asyncio.sleep(settings.ingest_interval_minutes*60)


if __name__=="__main__": asyncio.run(main())
