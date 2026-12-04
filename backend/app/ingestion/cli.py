import argparse
import asyncio

from app.db.session import SessionLocal
from app.ingestion.runner import ingest_open_meteo


async def main():
    parser=argparse.ArgumentParser(description="Fetch and store real Open-Meteo weather-model forecasts for one location.")
    parser.add_argument("--latitude",type=float,required=True)
    parser.add_argument("--longitude",type=float,required=True)
    args=parser.parse_args()
    with SessionLocal() as db:
        print(await ingest_open_meteo(db,args.latitude,args.longitude))


if __name__=="__main__": asyncio.run(main())
