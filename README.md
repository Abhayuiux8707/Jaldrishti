<div align="center">

<img src="public/favicon.svg" width="88" alt="JALDRISHTI logo" />

# JALDRISHTI

**Community eyes on rising water.**
A flood and landslide platform that connects the people who see a hazard first with the officials who have to act on it.

[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![PostGIS ready](https://img.shields.io/badge/PostGIS-ready-336791?logo=postgresql&logoColor=white)](https://postgis.net)
[![Offline first](https://img.shields.io/badge/offline-first-0e7490)](#principles)
[![Tests](https://img.shields.io/badge/tests-22%20passing-2e7d32)](#run-the-tests)

Pilot districts: **Chamoli** (Uttarakhand) · **Dhemaji** (Assam) · **Sindhupalchok** (Nepal)

| 📱 Mobile: Community app | 🖥️ Desktop: Authority console |
| :---: | :---: |
| **[jaldrishti-pearl.vercel.app](https://jaldrishti-pearl.vercel.app)** | **[jaldrishti-pearl.vercel.app/ops](https://jaldrishti-pearl.vercel.app/ops/)** |
| For citizens. Open it on your phone. | For district officials. Open demo: just press **Sign in**. |

Both are fully responsive: the community app also works on tablets and laptops, and the console works on phones and tablets.

**[Source code](https://github.com/Abhayuiux8707/Jaldrishti)** · **[Screen gallery (all screens)](docs/screens/README.md)** · **[Documentation](docs/README.md)**

</div>

<p align="center">
  <img src="docs/screens/community-mobile/01-splash.png" width="200" alt="Splash screen" />
  &nbsp;
  <img src="docs/screens/community-mobile/23-home-with-alert.png" width="200" alt="Home screen with an active district alert" />
  &nbsp;
  <img src="docs/screens/community-mobile/24-alert-takeover.png" width="200" alt="Full-screen flash flood warning" />
  &nbsp;
  <img src="docs/screens/community-mobile/16-ask-jaldrishti.png" width="200" alt="Ask JALDRISHTI voice assistant" />
</p>

<p align="center">
  <img src="docs/screens/console-desktop/04-case-file.png" width="820" alt="Authority console review queue with case file and evidence signals" />
</p>

---

## Try it in two minutes

No install, no account, no credentials. Both links use the same live data.

| Step | 📱 Community app (use your **phone**) | 🖥️ Authority console (use a **laptop or desktop**) |
| --- | --- | --- |
| 1 | Open **[jaldrishti-pearl.vercel.app](https://jaldrishti-pearl.vercel.app)** on your phone (or scan it from a laptop browser in phone view) | Open **[jaldrishti-pearl.vercel.app/ops](https://jaldrishti-pearl.vercel.app/ops/)** in Chrome, Edge or Safari |
| 2 | Watch the splash screen, then swipe through the 4 onboarding slides | Press **Sign in**. Leave the fields empty: this is an open demo |
| 3 | Pick a district (Chamoli, Dhemaji or Sindhupalchok) | Look at **Overview**, then open **Review queue** and click any report |
| 4 | Tap **Report** and go through the 3 steps, or tap the red **SOS** button | Press **Start review** and verify the report, or move it on the **Incident board** |
| 5 | Open **Map** and switch between *What's happening*, *Rain ahead*, *Find help* and *Live weather* | Go to **Community alerts**, send a *Flash flood warning* to the phone's district |
| 6 | Within about 20 seconds the phone shows the full-screen warning | End the alert with a reason, then see it all in the **Audit log** |

> **Tip:** to see both sides at once, open the console on your laptop and the community app on your phone, set to the same district. On a phone you can also tap **Share → Add to Home Screen** to install the app.

## The problem

In the Himalaya and the Brahmaputra plains, a flash flood or landslide can reach a village faster than the news does. The first people to see it are the people who live there. Today their warnings travel by phone calls and WhatsApp forwards. Officials can't verify these messages, can't map them and can't answer them.

JALDRISHTI gives both sides one shared, honest picture:

- **Citizens** report what they see in seconds, by tap or by voice, even offline. They then see what happens to their report.
- **Officials** get a review queue with evidence, a live map, an incident board and a way to warn a whole district at once. Every decision is made by a person and recorded with their name.

## Two apps, one loop

```mermaid
sequenceDiagram
  autonumber
  actor C as Citizen (phone)
  participant P as Community app
  participant API as JALDRISHTI API
  participant O as Authority console
  actor R as District official
  C->>P: SOS or "Report what you see"
  P-->>P: Saved on the phone first (offline outbox)
  P->>API: Sent when there is a connection
  API->>O: New report appears within about 8 s (urgent ones alert)
  R->>O: Review → verify → start response, each with a reason
  O->>API: Decision recorded in the audit log
  API-->>P: "Reviewed" / "Response under way" update for the citizen
  R->>O: Send a district alert (flash flood warning)
  API-->>P: Full-screen warning on every phone in that district within about 20 s
```

## What's inside

### Community app (phone)

| | |
| --- | --- |
| <img src="docs/screens/community-mobile/09-report-what.png" width="220" alt="Report flow" /> | **Report in three steps.** Illustrated hazard cards, voice input in English, Hindi or Hinglish, and a map pin. Reports are saved on the phone and sent when a signal returns.<br><br>**One-tap SOS.** Sends position and "people at risk", and is honest about delivery: *"Saved on this phone — not sent yet"* until the server confirms.<br><br>**Status you can follow.** Sent → Reviewed → Response, with update cards when an official acts. |
| <img src="docs/screens/community-mobile/11-map-whats-happening.png" width="220" alt="Maps" /> | **Assistive maps.** What's happening nearby (public locations rounded to about 100 m), rain ahead, live weather layers, and help points (hospitals, police, shelters) from OpenStreetMap.<br><br>**Rain clock.** The next 24 hours of rain as a dial, from a weather model, labelled as a forecast and not a measurement. |
| <img src="docs/screens/community-mobile/15-prepare.png" width="220" alt="Prepare" /> | **Prepare.** An illustrated safety guide and a go-bag checklist that work offline.<br><br>**Ask JALDRISHTI.** A voice assistant ("Jal") that answers only from the safety guide and live data, shows its source, and never says an area is safe. |

### Authority console (desktop)

<table>
<tr>
<td width="50%"><img src="docs/screens/console-desktop/02-overview.png" alt="Overview" /><br><b>Overview.</b> Workload, 14-day trend, review status and weather in each district. Every figure comes straight from submitted reports.</td>
<td width="50%"><img src="docs/screens/console-desktop/07-live-map.png" alt="Live map" /><br><b>Live map.</b> Hotspots found by DBSCAN clustering (3 or more reports within 30 km), live rain, cloud and wind layers, and review-state filters.</td>
</tr>
<tr>
<td><img src="docs/screens/console-desktop/05-incident-board.png" alt="Incident board" /><br><b>Incident board.</b> New → Acknowledged → Monitoring → Response under way → Resolved. Every move needs a reason and is audited.</td>
<td><img src="docs/screens/console-desktop/06-community-alerts.png" alt="Community alerts" /><br><b>Community alerts.</b> Templates for flash flood, heavy rain, landslide and evacuation, with a live preview of exactly what phones will show. Officials can end an alert early, giving a reason.</td>
</tr>
</table>

## Principles

These are built into the product, not just written down.

- **No fake data.** Forecasts come from Open-Meteo, with OpenWeather as an optional second source. Sample data exists only when a presenter loads it, and both apps badge it as **Demo**.
- **Provenance and freshness.** Every value shows its source and age. Two forecasts are shown side by side so disagreement is visible.
- **People decide.** Only a signed-in reviewer can verify a report. There is no AI risk score, and nothing ever says an area is "safe".
- **Honest states.** Delivery, review and response are tracked separately. Feeds that aren't connected (river gauges, IMD/NDMA/DHM warnings) are shown as *Not connected*, never hidden.
- **Offline first.** Reports are saved on the phone and sent when a connection returns. The app shell and the last alerts are cached.
- **Accountable.** Every sign-in, decision, assignment, alert and demo-data action is written to the audit log with a name and a reason.
- **Accessible.** Light and dark themes, adjustable text size, large touch targets, voice in and out, and illustrations that need no reading.

## Assistive intelligence, and its limits

Everything runs on transparent rules or classic algorithms, explains why it made a suggestion, and leaves the decision to a person.

| Feature | How it works |
| --- | --- |
| Hazard-type suggestion | On-device keyword matching (English, Hindi, Hinglish). Shows the words it matched. |
| Duplicate detection | TF-IDF text similarity combined with distance, time and category. Shows a score and its reasons. |
| Hotspots | DBSCAN clustering on the live map. |
| Voice | The browser's speech-to-text and read-aloud engines. |
| What it never does | Risk scores, automatic verification, or telling anyone an area is safe. |

## Architecture

```mermaid
flowchart LR
  subgraph Phone
    CA[Community app<br/>React 19 · offline outbox · service worker]
  end
  subgraph Desk
    OC[Authority console<br/>React 19 · Leaflet]
  end
  CA -- REST /api/v1 --> API
  OC -- REST /api/v1 + bearer token --> API
  API[FastAPI modular monolith<br/>reports · review · alerts · audit] --> DB[(SQLite dev<br/>PostgreSQL + PostGIS)]
  API -- cached, rate-limited --> OM[Open-Meteo<br/>hourly forecast]
  API -- key stays on server --> OW[OpenWeather<br/>current · forecast · map tiles]
  API -- on demand, cached --> OSM[OpenStreetMap Overpass<br/>help points]
```

More detail: [High-level design](docs/architecture/hld.md) · [Low-level design](docs/architecture/lld.md) · [API reference](docs/reference/api.md) · [ARCHITECTURE.md](ARCHITECTURE.md)

## Documentation

| Document | What's in it |
| --- | --- |
| [High-level design (HLD)](docs/architecture/hld.md) | Goals, principles, system context, containers, deployment, quality attributes, design decisions |
| [Low-level design (LLD)](docs/architecture/lld.md) | Code modules, data model (ER diagram), state machines, API surface, sequence diagrams, security |
| [Information architecture](docs/product/information-architecture.md) | Sitemaps of both apps, navigation model, roles, shared vocabulary |
| [User flows](docs/product/user-flows.md) | Onboarding, reporting, SOS, alerts, review, response, sending alerts, data trust |
| [Screen gallery](docs/screens/README.md) | Every screen of both apps, on phone and desktop (67 screenshots) |
| [API reference](docs/reference/api.md) | Endpoints, fields and response envelope |
| [All docs](docs/README.md) | Full index |

## Run it locally

You need **Python 3.12+** and **Node.js 20.19+**.

**1. Set up the API** (first time only)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
cd ..
```

Set `SECRET_KEY` in `backend/.env` to a long random value. If you leave it empty, sign-ins end whenever the API restarts.

**2. Start the API** (from the project root)

```powershell
npm run dev:api
```

The API docs are at `http://localhost:8001/docs`.

**3. Start the web app** (in a second terminal)

```powershell
npm install
npm run dev
```

| App | Address |
| --- | --- |
| Community app | http://localhost:5173/ |
| Authority console | http://localhost:5173/ops/ |

**4. Create a console account** (from the `backend` folder). The role can be `reviewer`, `coordinator` or `admin`.

```powershell
.\.venv\Scripts\python.exe -m app.cli create-user --email you@example.org --name "Your Name" --role coordinator
```

### Open it on your phone

With your phone and computer on the same Wi-Fi, run `npm run dev:phone` instead of `npm run dev`. This serves the app over HTTPS, which phones need for GPS and the microphone. Open the **Network** address Vite prints, for example `https://192.168.1.7:5173/`, and tap **Advanced → Proceed** at the self-signed certificate warning. If Windows Firewall asks, allow Node.js on private networks.

## Presenting JALDRISHTI

The apps include presenter controls so a demo can go from a brand-new install to a district that has been busy for two weeks.

1. **Start empty.** In the console, go to **Data sources → Clear demo data**. On the phone, go to **Settings → Start fresh as a new user**.
2. **Onboard.** After the splash screen, go through the four story slides and choose a district. Home is quiet.
3. **Load two weeks of activity.** Go to **Data sources → Load demo data**. This adds 40 reports across the three districts, with reviews, team dispatches and notes, plus 3 past alerts. All of it carries a **Demo** badge.
4. **Report.** Send an SOS or a report from the phone. It appears in the console with an urgent alert. Review it, verify it and start a response, and the phone gets the updates.
5. **Warn the district.** Go to **Community alerts**, pick *Flash flood warning* and send it. Within about 20 seconds every phone set to that district shows a full-screen warning with sound and vibration.
6. **Stand down.** End the alert with a reason. It moves to the record.

The same controls are available from the command line (run from `backend`):

```powershell
.\.venv\Scripts\python.exe -m app.cli demo-seed
```

```powershell
.\.venv\Scripts\python.exe -m app.cli demo-clear
```

Demo controls are disabled when `APP_ENV=production`.

## Live demo on Vercel

| | Link | Built for |
| --- | --- | --- |
| 📱 Community app | https://jaldrishti-pearl.vercel.app | Phones first; also tablets and laptops. Can be added to the home screen. |
| 🖥️ Authority console | https://jaldrishti-pearl.vercel.app/ops/ | Desktops first; also tablets and phones. |

The live console is an open demo: press **Sign in** with any or no details and you enter as **Demo visitor** (set by `DEMO_OPEN_ACCESS=true`, which is ignored when `APP_ENV=production`). Everything a visitor does is labelled and resets automatically.

The web app is served as static files and the API runs as one Python function ([api/index.py](api/index.py)). Vercel functions have no lasting disk, so each cold start creates a fresh SQLite database with the labelled demo data, a demo coordinator account (from the `DEMO_LOGIN_EMAIL` and `DEMO_LOGIN_PASSWORD` environment variables) and fresh Open-Meteo forecasts. Reports and alerts added during a visit last until the function goes idle. For a lasting deployment, point `DATABASE_URL` at PostgreSQL with PostGIS.

Environment variables on Vercel: `SECRET_KEY`, `DEMO_LOGIN_EMAIL`, `DEMO_LOGIN_PASSWORD`, and optionally `OPENWEATHER_API_KEY`. Pushes to `main` redeploy automatically.

## Data sources

| Source | Used for | Status |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com) | Hourly rain forecast, rain clock, rain maps | Connected, no key needed (CC BY 4.0) |
| [OpenWeather](https://openweathermap.org) | Current conditions, second forecast, live map layers | Optional: set `OPENWEATHER_API_KEY` in `backend/.env` |
| [OpenStreetMap](https://www.openstreetmap.org) | Basemap and help points (Overpass) | Connected. Use your own tile provider in production. |
| District officials, through JALDRISHTI | Community alerts | Connected |
| CWC / DHM Nepal river gauges | River levels | Not connected |
| IMD / NDMA / DHM national warnings | Official warnings | Not connected |

The OpenWeather key never leaves the server. Calls are cached and kept under the free plan's limit of 60 per minute (40 for map tiles, 15 for data).

**Fetch real forecasts and help points** (run from `backend`):

```powershell
.\.venv\Scripts\python.exe -m app.cli ingest-regions
```

```powershell
.\.venv\Scripts\python.exe -m app.cli fetch-help-points
```

## Roles

| Role | Can do |
| --- | --- |
| Reviewer | Review reports (verify, mark not confirmed, request info, mark duplicate) and add notes |
| Coordinator | Everything a reviewer can, plus change response status, assign teams, send community alerts and manage demo data |
| Admin | Everything |

Team assignments are recorded only in JALDRISHTI. No external dispatch system is connected.

## Run the tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q
```

## Project layout

```
src/
  design/       design tokens, components, charts, illustrations, the Jal avatar
  community/    the public phone app (pages, components, safety content)
  authority/    the authority console (pages, live alerts)
  shared/       API client, offline outbox, maps, weather, alerts, hotspots (DBSCAN)
backend/
  app/api/v1/   reports, review, alerts, weather, help points, sources, auth
  app/services/ report lifecycle, duplicate similarity, freshness, demo data, audit
  tests/        API and authority workflow tests
docs/
  architecture/ HLD and LLD
  product/      information architecture, user flows, UX blueprint
  screens/      screenshots of every screen (phone + desktop, both apps)
  reference/    API, data sources, frontend-backend mapping
scripts/        live smoke test, screenshot capture, gallery builder
api/            Vercel serverless entry
```

## Before production

JALDRISHTI is a working pilot, not a deployed service. A real deployment still needs:

- managed secrets and a PostGIS host
- identity provisioning for officials
- media storage and retention rules
- a licensed map tile provider
- connections to national warning and river-gauge feeds
- operating procedures validated with district disaster-management authorities

Places in the demo data are real towns. The events and people in it are invented.
