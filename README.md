# JALDRISHTI

Community flood and landslide reporting for Uttarakhand, Assam and Nepal, with an authority console for reviewing reports and coordinating the response.

Two apps share one codebase:

| App | URL (local) | For |
| --- | --- | --- |
| Community app (phone) | `http://localhost:5173/` | The public: one-tap SOS, report hazards (by voice too), rain clock, assistive maps, illustrated safety guide, voice assistant |
| Command dashboard (desktop) | `http://localhost:5173/ops/` | Officials: review queue with evidence and suggested duplicates, hotspots, incident board, live map, data sources, audit log |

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

## Open the community app on your phone

Your phone and computer must be on the same Wi-Fi.

1. Start the API as above (`npm run dev:api`).
2. In a second terminal, start the web app in phone mode. This serves it over HTTPS, which phones require for GPS and the microphone:

```powershell
npm run dev:phone
```

3. Vite prints a **Network** address such as `https://192.168.1.7:5173/`. Open it on your phone.
4. The phone warns that the certificate is self-signed. Tap **Advanced → Proceed**. This is expected for local testing.
5. Optional: from the browser menu, choose **Add to Home screen** so it opens full screen like an app.

The dashboard is at the same address with `/ops/` on the end. If Windows Firewall asks, allow Node.js on **private** networks.

## Useful commands

Run these from the `backend` folder.

**Create an authority account.** The role can be `reviewer`, `coordinator` or `admin`. You will be asked for a password of at least 10 characters.

```powershell
.\.venv\Scripts\python.exe -m app.cli create-user --email you@example.org --name "Your Name" --role coordinator
```

**Fetch real rain forecasts** on a 4 × 4 grid over Chamoli, Dhemaji and Sindhupalchok (this powers the rain maps and the rain clock):

```powershell
.\.venv\Scripts\python.exe -m app.cli ingest-regions
```

**Fetch hospitals, police, fire stations and shelters** from OpenStreetMap for the "Find help" map. The API also fetches these on demand and caches them:

```powershell
.\.venv\Scripts\python.exe -m app.cli fetch-help-points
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

## Second weather source: OpenWeather (optional)

Open-Meteo stays the main forecast (hourly, no key). If `OPENWEATHER_API_KEY` is set in `backend/.env`, the apps also show:

- **Live weather layers** (rain, clouds, wind, temperature) on the community map ("Live weather") and the console's live map
- **Current conditions** on the community home screen and for each district on the console overview
- **Two forecasts side by side** (Open-Meteo vs OpenWeather, next 24 h) on the map and on each case file, so disagreement is visible

The key stays on the server: phones and browsers only talk to our API. Calls are cached and capped below the free plan's 60 per minute (40 for map tiles, 15 for data). Without a key, these features are hidden. A new key can take up to 2 hours to start working.

## Assistive intelligence (and its limits)

Everything below runs on transparent rules or classic algorithms. Each result shows why it was suggested, and a person always decides.

- **Hazard-type suggestion.** The report screen suggests a hazard type from what someone types or says, in English, Hindi or Hinglish keywords. It runs on the phone and shows which words it matched.
- **Duplicate detection.** For officials: TF-IDF text similarity combined with distance, time and category. It shows a score and its reasons.
- **Hotspots.** DBSCAN clustering on the live map (3 or more reports within 30 km).
- **Voice.** Speech-to-text and read-aloud use the browser's speech engines. On Android Chrome, the phone's speech service does the recognition.
- **What it never does.** No risk score, no automatic verification, and nothing ever says an area is safe.

## Photos

Illustrations are drawn in code and work offline. To use real photos instead, put them in `public/images/`. The exact file names are listed in [public/images/README.md](public/images/README.md).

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
