# Jaldrishti

Jaldrishti is an AI-assisted, community-centred disaster intelligence platform, beginning with floods and flash floods in Uttarakhand, Assam, and Nepal. This frontend prototype currently contains the Community experience.

## Run the connected local prototype

Use Python 3.12+ and Node.js 20.19+ or 22.12+.

### API with SQLite (no Docker required)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
cd ..
npm run dev:api
```

On first start, the API creates a local SQLite database at `backend/jaldrishti-dev.db`. OpenAPI is at `http://localhost:8001/docs`.

In another terminal, from the project root:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

The example frontend env opts into backend mode. Restart Vite after changing environment values. `VITE_DATA_MODE=demo` restores clearly labelled sample content. In backend mode, report submission, the Community reports feed, area forecast and map overlays use the API; sample incident pins are not mixed into the map.

The map uses OpenStreetMap tiles and keeps visible attribution on the map. Tile service availability is best-effort; do not prefetch or use these public tiles for offline maps. Change `VITE_MAP_TILE_URL` to a tile provider you are licensed to use before production or offline deployment. See the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).

### PostgreSQL + PostGIS

Install Docker Desktop, copy `.env.example` to `.env`, set a unique local `POSTGRES_PASSWORD`, and copy `backend/.env.example` to `backend/.env`. Then run:

```powershell
docker compose up --build
```

Compose runs Alembic migrations before starting the API and exposes the database/API only on localhost (API host port `8001`). Stop with `docker compose down`; preserve local database data by default. Use `docker compose down -v` only when you intend to erase the local database volume.

### Ingest one real forecast point

The Open-Meteo adapter requires a location supplied by the operator and requests two days of hourly precipitation, temperature, and wind model forecasts. It does not create official alerts or infer flood risk. For non-commercial local use:

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.ingestion.cli --latitude <latitude> --longitude <longitude>
```

Open-Meteo's free endpoint is non-commercial, requires CC BY 4.0 attribution, is rate-limited, and has no uptime guarantee. Model update timing depends on the selected model, so forecast data freshness remains `unknown` until the matching model's availability is resolved. See [source readiness and limitations](docs/environmental-sources.md).

## Test and build

From the project root, with the backend virtual environment active:

```powershell
python -m pytest backend/tests -q
npm run build
```

## Current boundaries

The backend now persists reports and histories, separates receipt/verification/operations, provides protected authority-review endpoints, PostGIS-ready map and area queries, and tracks source/ingestion health. The frontend's report form does not upload photos; no login, offline sync, authority UI, real official alert feed, river gauge feed, or emergency-service connection is configured. Open-Meteo supplies weather-model forecasts, not ground measurements, river levels, flood warnings, or a verified risk assessment. This remains a development foundation, not an operational emergency service.

The frontend uses React, Vite, and UX4G. UX4G's light theme is the default; use **Settings & accessibility** to switch to dark mode and adjust text size.
