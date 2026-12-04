# JALDRISHTI

Community flood and landslide reporting for Uttarakhand, Assam and Nepal, with an authority console for reviewing reports and coordinating the response.

Two apps share one codebase:

| App | URL (local) | For |
| --- | --- | --- |
| Community app | `http://localhost:5173/` | The public: report hazards, follow reports, see rain forecasts and maps, prepare, get help |
| Authority console | `http://localhost:5173/#/ops` | Reviewers and coordinators: review queue, evidence, incident board, live map, data sources, audit log |

## Principles built into the product

- **No fake data.** Forecasts come from Open-Meteo. Sample reports are created only by `demo-seed`, and both apps label them "Demo".
- **Provenance and freshness.** Every value shows its source and age.
- **People decide.** Only a signed-in reviewer can verify a report. There is no AI risk score, and nothing ever says an area is "safe".
- **Honest states.** Delivery, review and response are tracked separately. Feeds that aren't connected (river gauges, official warnings) are shown as "Not connected".
- **Offline-first.** Reports are saved on the phone and sent when a connection returns. The app shell is cached.
- **Accountable.** Every sign-in, decision and assignment is written to the audit log with the person's name and reason.

## Run it locally

You need Python 3.12+ and Node.js 20.19+.

**1. API (first time)**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
cd ..
```

Set `SECRET_KEY` in `backend/.env` to a long random value. If it is empty, sign-ins end whenever the API restarts.

**2. Start the API** (from the project root)

```powershell
npm run dev:api
```

The SQLite database is always `backend/jaldrishti-dev.db`, wherever you start the API from. The API docs are at `http://localhost:8001/docs`.

**3. Start the web app** (in a second terminal)

```powershell
npm install
npm run dev
```

## Useful commands

Run these from the `backend` folder.

**Create an authority account.** The role can be `reviewer`, `coordinator` or `admin`. You will be asked for a password of at least 10 characters.

```powershell
.\.venv\Scripts\python.exe -m app.cli create-user --email you@example.org --name "Your Name" --role coordinator
```

**Fetch real rain forecasts** for Chamoli, Dhemaji and Sindhupalchok:

```powershell
.\.venv\Scripts\python.exe -m app.cli ingest-regions
```

**Add or remove the 9 labelled demo reports:**

```powershell
.\.venv\Scripts\python.exe -m app.cli demo-seed
```

```powershell
.\.venv\Scripts\python.exe -m app.cli demo-clear
```

**Run the tests:**

```powershell
.\.venv\Scripts\python.exe -m pytest tests -q
```

## Roles

| Role | Can do |
| --- | --- |
| Reviewer | Review reports (verify, mark not confirmed, request info, mark duplicate) and add notes |
| Coordinator | Everything a reviewer can, plus change response status and assign teams |
| Admin | Everything |

Team assignments are recorded only in JALDRISHTI. No external dispatch system is connected.

## Maps

The default basemap is OpenStreetMap's standard tile server. It needs attribution and suits light development use only ([tile policy](https://operations.osmfoundation.org/policies/tiles/)). Before production or offline use, set `VITE_MAP_TILES` in `.env.local` to a tile provider you are licensed to use.

## Project layout

- `src/design/`: design tokens, components and charts (light and dark themes)
- `src/community/`: the public app
- `src/authority/`: the authority console
- `src/shared/`: API client, offline outbox, map, domain states
- `backend/`: FastAPI, SQLAlchemy and Alembic (SQLite for development, PostGIS-ready)
