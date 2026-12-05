# High-level design (HLD)

JALDRISHTI connects two groups during a flood or landslide: **people on the ground** who see what is happening, and the **district officials** who must decide what to do about it. This page shows the big picture: the parts of the system, how data moves between them, and why the main design choices were made.

> Related: [Low-level design](lld.md) · [Information architecture](../product/information-architecture.md) · [User flows](../product/user-flows.md) · [Screen gallery](../screens/README.md)

---

## 1. Goals and non-goals

| Goals | Non-goals (on purpose) |
|---|---|
| Let anyone report a hazard in under a minute, even with no signal | Replace official warning systems (IMD, NDMA, DHM Nepal) |
| Give officials one queue to review, verify and act on reports | Let an AI decide what is true: **only a named human verifies** |
| Let officials send a district alert that the public sees instantly | Show made-up data: a missing value is shown as missing |
| Show weather and rain context, always with its source and age | Collect personal data beyond what a report needs |
| Work on cheap phones, slow networks, and in three languages | Native apps: one responsive web app covers phones and desktops |

## 2. Core principles

1. **No fake data.** Every number carries its source, unit and time. If a source is down, the UI says so.
2. **Provenance everywhere.** Weather says "Open-Meteo forecast, ingested 17:22 UTC", not just "12 mm".
3. **AI suggests, humans decide.** Hazard-type suggestions, duplicate hints and hotspots are labelled as assistance; verification is a recorded human decision.
4. **Offline-first.** A report is saved on the phone first and only marked "received" once the server confirms it.
5. **Honest states.** "Sent", "received", "under review" and "verified" are different states, and the app never blurs them.
6. **Everything is audited.** Every sign-in, review, alert and assignment is written to an audit log.

## 3. System context

```mermaid
flowchart LR
  Citizen([Person in the district<br/>phone / laptop])
  Official([District official<br/>reviewer · coordinator])
  subgraph JALDRISHTI
    CA[Community app<br/>/]
    OC[Authority console<br/>/ops/]
    API[(JALDRISHTI API<br/>FastAPI)]
  end
  OM[Open-Meteo<br/>rain forecasts]
  OW[OpenWeather<br/>current weather + map tiles]
  OSM[OpenStreetMap / Overpass<br/>hospitals, shelters, police]
  Citizen -- reports, SOS, reads alerts --> CA
  Official -- reviews, verifies, sends alerts --> OC
  CA <--> API
  OC <--> API
  API -- scheduled pull --> OM
  API -- proxied, key kept on server --> OW
  API -- cached lookup --> OSM
```

## 4. Container view

```mermaid
flowchart TB
  subgraph Browser["Browser (phone or desktop)"]
    direction TB
    CA["Community app (React 19)<br/>hash router · offline outbox · voice · on-device AI"]
    OC["Authority console (React 19)<br/>queue · case file · incidents · alerts · live map · audit"]
    LS[("localStorage / sessionStorage<br/>prefs · outbox · my reports · seen alerts")]
    CA --- LS
    OC --- LS
  end
  subgraph Server["Server"]
    direction TB
    API["FastAPI app /api/v1<br/>rate limit · CORS · auth"]
    SVC["Services<br/>reports · similarity · audit · freshness · demo seed"]
    ING["Ingestion<br/>Open-Meteo adapter · run tracking"]
    DB[("SQL database<br/>SQLite (demo) · PostgreSQL + PostGIS (production)")]
    API --> SVC --> DB
    ING --> DB
  end
  CA -- "REST + JSON" --> API
  OC -- "REST + JSON (Bearer token)" --> API
  ING -- HTTPS --> OM[Open-Meteo]
  API -- HTTPS --> OW[OpenWeather]
  API -- HTTPS --> OSM[Overpass API]
```

| Container | Technology | Responsibility |
|---|---|---|
| Community app | React 19, Vite 8, Leaflet, lucide icons | Report, SOS, maps, alerts, preparedness, assistant, settings |
| Authority console | Same codebase, second entry (`/ops/`) | Review queue, verification, incidents, alerts, live map, data sources, audit |
| API | FastAPI, Pydantic, SQLAlchemy 2 | Validation, state machines, auth, provenance, rate limiting |
| Ingestion | httpx + scheduler / CLI | Pulls forecasts, records every run and source health |
| Database | SQLite on Vercel demo, PostgreSQL + PostGIS for production | Reports, histories, verifications, alerts, observations, users, audit |

## 5. Deployment (live demo)

```mermaid
flowchart LR
  U[Visitor] -->|HTTPS| V[Vercel edge]
  V -->|"/ , /ops/ , assets"| S[Static build<br/>dist/]
  V -->|"/api/* , /health/*"| F["Python function<br/>api/index.py"]
  F --> T[("SQLite in /tmp<br/>seeded on cold start")]
  F --> OM[Open-Meteo]
  F --> OW[OpenWeather]
  GH[GitHub main branch] -->|push = deploy| V
```

- **Every push to `main` deploys automatically.**
- **Each serverless instance builds its own database on cold start.** It creates the schema, adds 40 demo reports and 3 demo alerts, and pulls live forecasts for the 3 districts.
- **Demo IDs are deterministic (`uuid5`)**, so every instance has the same records and links never break.
- **Open demo access:** the console's **Sign in** button works with empty fields. Visitors get a fixed demo coordinator identity. This is a flag (`DEMO_OPEN_ACCESS`) and is always off when `APP_ENV=production`.

## 6. Key quality attributes

| Attribute | How it is achieved |
|---|---|
| **Reliability on bad networks** | Outbox with idempotency keys; retries can never duplicate a report |
| **Trust** | Separate delivery, verification and operational states; human-only verification; full audit log |
| **Privacy** | Public map rounds locations to about 100 m; reporter names are hidden from the public; no tracking |
| **Accessibility** | Large touch targets, text-size setting, dark mode, reduced motion, read-aloud, voice input |
| **Language** | English, Hindi, Assamese, Nepali, Bengali for UI and speech locales |
| **Security** | Hashed passwords, signed tokens, role checks, rate limiting, secrets only on the server |
| **Cost** | Free data sources; the whole demo runs on free hosting |

## 7. Why these choices

| Decision | Alternatives considered | Reason |
|---|---|---|
| One web app for phone and desktop | Native Android + web console | One codebase, installable, works on any phone, no app-store friction during a disaster |
| Modular monolith API | Microservices | Small team; clear modules inside one deployable are easier to run and reason about |
| Rule-based, on-device AI | Cloud LLM | Works offline, explainable ("matched: *flood, knee deep*"), no data leaves the phone |
| Retrieval-only assistant | Generative chatbot | Cannot invent safety advice; every answer cites its source |
| SQLite for the demo | Hosted Postgres | Zero setup for reviewers; the same models run on PostgreSQL + PostGIS in production |
