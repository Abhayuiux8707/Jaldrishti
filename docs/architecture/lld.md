# Low-level design (LLD)

This page goes one level deeper than the [high-level design](hld.md). It covers the code modules, the data model, the API, the state machines, and the main sequences step by step.

---

## 1. Repository layout

```
Jaldrishti/
├─ index.html              Community app entry  (/)
├─ ops/index.html          Authority console entry (/ops/)
├─ src/
│  ├─ main.jsx             Picks the app by entry point
│  ├─ community/           CommunityApp, pages/, components/ (Splash, SosSheet, DistrictAlerts…), content/guidance.js
│  ├─ authority/           OpsApp, pages/ (Overview, Queue, Incidents, Alerts, OpsMap, Sources, Audit), LiveAlerts
│  ├─ shared/              api/client.js · offline/store.js · ai/ (classify, hotspots) · map/MapView · weather/live
│  │                       alerts.jsx · prefs.jsx · router.js · voice.js · domain.js
│  └─ design/              Design tokens + CSS (base, layout, components, features), ui.jsx, Logo, illustrations
├─ backend/app/
│  ├─ main.py              FastAPI app, CORS, rate limiting, error envelope
│  ├─ api/v1/              auth · reports · authority · authority_alerts · alerts · environmental · map_data
│  │                       help_points · sources · weather
│  ├─ services/            reports (state machine) · similarity · audit · freshness · demo (seed)
│  ├─ ingestion/           open_meteo adapter · runner · CLI
│  ├─ core/                config (settings) · security (hashing, tokens, roles, demo visitor)
│  ├─ db/                  engine + session
│  ├─ models.py            SQLAlchemy models
│  └─ schemas.py           Pydantic request/response models
├─ api/index.py            Vercel serverless entry (bootstraps the demo database)
├─ scripts/smoke_live.py   Checks every request a visitor's browser makes
└─ docs/                   You are here
```

## 2. Frontend modules

```mermaid
flowchart LR
  subgraph Community
    CApp[CommunityApp] --> Pages[Home · Map · Report · Prepare · Assistant<br/>Reports feed · Report detail · My reports · Settings · Help]
    CApp --> Comp[Splash · Onboarding · SosSheet · DistrictAlerts · StatusUpdates]
  end
  subgraph Console
    OApp[OpsApp] --> OPages[Overview · Queue/Case file · Incidents · Alerts · Live map · Sources · Audit]
    OApp --> Live[LiveAlerts poller]
  end
  subgraph Shared
    Client[api/client.js]
    Store[offline/store.js<br/>outbox + my reports]
    AI[ai/classify.js<br/>ai/hotspots.js]
    Map[map/MapView]
    Prefs[prefs.jsx]
    Voice[voice.js]
    Router[router.js]
  end
  Pages --> Client & Store & AI & Map & Prefs & Voice & Router
  OPages --> Client & AI & Map & Router
```

| Module | What it does |
|---|---|
| `router.js` | Tiny hash router (`#/map`, `#/reports/:id`). No server rewrites needed. |
| `api/client.js` | One `fetch` wrapper: base URL, Bearer token, error envelope, timeouts. |
| `offline/store.js` | **Outbox**: reports wait here with an idempotency key until the server confirms them. Retries on reconnect. |
| `ai/classify.js` | Weighted-keyword hazard suggestion in English, Hindi and Hinglish. Shows the matched words. Runs on the device. |
| `ai/hotspots.js` | DBSCAN clustering (8 km, 2 or more points) for map hotspots. Not a risk score. |
| `prefs.jsx` | Theme, text size, language, district, onboarding flag (`jaldrishti.prefs.v2`). |
| `voice.js` | Web Speech API for read-aloud and dictation with Indian and Nepali locales. |
| `alerts.jsx` | Shared alert levels (advisory / watch / warning) so the console preview equals what the public sees. |
| `weather/live.jsx` | OpenWeather current weather and tile layers; hides itself when there is no key. |

### Client-side storage keys

| Key | Storage | Purpose |
|---|---|---|
| `jaldrishti.prefs.v2` | local | User preferences |
| `jaldrishti.outbox.v1` | local | Reports not yet confirmed by the server |
| `jaldrishti.myReports.v1` | local | Receipts of the user's own reports |
| `jaldrishti.alertsSeen.v1` | local | Alerts already acknowledged (so the full-screen takeover shows once) |
| `jaldrishti.splashShown` | session | Launch splash shown once per tab |
| `jaldrishti.ops.session` | session | Console token (cleared when the tab closes) |

## 3. Data model

```mermaid
erDiagram
  REPORTS ||--o{ REPORT_STATUS_HISTORY : "every state change"
  REPORTS ||--o{ VERIFICATION_RECORDS : "human decisions"
  REPORTS ||--o{ ATTACHMENTS : "photos"
  REPORTS ||--o{ INCIDENT_ASSIGNMENTS : "teams"
  REPORTS ||--o{ INCIDENT_NOTES : "notes"
  DATA_SOURCES ||--o{ INGESTION_RUNS : "each pull"
  DATA_SOURCES ||--o{ ENVIRONMENTAL_OBSERVATIONS : "provides"
  DATA_SOURCES ||--o{ ALERTS : "optional origin"
  USERS ||--o{ AUDIT_LOG : "actor"

  REPORTS {
    uuid id PK
    string report_number "JD-…"
    string category
    string title
    text description
    string reporter_severity
    float latitude
    float longitude
    string location_precision
    string district
    string delivery_state
    string verification_state
    string operational_state
    datetime observed_at
    string idempotency_key UK
  }
  REPORT_STATUS_HISTORY {
    uuid id PK
    uuid report_id FK
    string dimension "verification | operational"
    string previous_status
    string new_status
    string changed_by
    string reason
  }
  VERIFICATION_RECORDS {
    uuid id PK
    uuid report_id FK
    string result
    string method
    string reviewer_id
    text notes
    json evidence_references
  }
  ALERTS {
    uuid id PK
    string category
    string severity "advisory | watch | warning"
    string title
    text description
    string origin_type
    datetime valid_from
    datetime valid_until
    string state "active | ended | expired"
  }
  DATA_SOURCES {
    uuid id PK
    string slug UK
    string provider
    string health_state
    datetime last_success_at
    int consecutive_failures
  }
  ENVIRONMENTAL_OBSERVATIONS {
    uuid id PK
    uuid source_id FK
    string observation_type "forecast | observation"
    string variable
    float value
    string unit
    datetime observation_time
    datetime ingestion_time
    string quality_flag
  }
  INGESTION_RUNS {
    uuid id PK
    uuid source_id FK
    string status
    int records_inserted
    text error_details
  }
  USERS {
    uuid id PK
    string email UK
    string role "reviewer | coordinator | admin"
    string password_hash
  }
  AUDIT_LOG {
    uuid id PK
    uuid actor_id FK
    string action
    string entity_type
    string entity_id
    json details
  }
  INCIDENT_ASSIGNMENTS {
    uuid id PK
    uuid report_id FK
    string team
    bool active
  }
  INCIDENT_NOTES {
    uuid id PK
    uuid report_id FK
    string author
    text body
  }
  ATTACHMENTS {
    uuid id PK
    uuid report_id FK
    string mime_type
    string visibility
  }
```

A report has **three independent state dimensions**: delivery (did it arrive), verification (is it true), and operational (what is being done). This keeps "we received it" separate from "it is confirmed" and from "help is on the way".

## 4. State machines

### Verification (enforced in `services/reports.py`)

```mermaid
stateDiagram-v2
  [*] --> unverified
  unverified --> under_review
  under_review --> verified
  under_review --> rejected
  under_review --> needs_more_information
  under_review --> duplicate
  needs_more_information --> under_review
  needs_more_information --> rejected
  verified --> under_review: reopen
  rejected --> under_review: reopen
  duplicate --> under_review: reopen
```

### Operational

```mermaid
stateDiagram-v2
  [*] --> new
  new --> acknowledged
  new --> monitoring
  new --> response_initiated
  acknowledged --> monitoring
  acknowledged --> response_initiated
  acknowledged --> closed
  monitoring --> response_initiated
  monitoring --> resolved
  monitoring --> closed
  response_initiated --> monitoring
  response_initiated --> resolved
  resolved --> monitoring
  resolved --> closed
  closed --> monitoring: reopen
```

Any transition not drawn here is rejected with `409`. Every allowed transition writes a `report_status_history` row with who, when and why, plus an `audit_log` entry.

### Community alert

```mermaid
stateDiagram-v2
  [*] --> active: coordinator sends
  active --> ended: coordinator ends (reason required)
  active --> expired: valid_until passes
```

### Report on the phone (offline outbox)

```mermaid
stateDiagram-v2
  [*] --> queued: saved on phone + idempotency key
  queued --> sending: online
  sending --> received: server returns persisted record
  sending --> queued: network error (retry later)
  sending --> failed: validation error (user can edit)
  received --> [*]
```

## 5. API surface (`/api/v1`)

Every response uses one envelope: `{ "data": …, "meta": … }` or `{ "error": { "code", "message", "details" } }`.

| Area | Endpoints | Auth |
|---|---|---|
| Auth | `GET /auth/config` · `POST /auth/login` · `GET /auth/me` | public / token |
| Reports (public) | `POST /reports` (idempotent) · `GET /reports` · `GET /reports/{id}` · `GET /reports/{id}/history` | public |
| Report review | `PATCH /reports/{id}` · `POST /reports/{id}/status` · `POST /reports/{id}/verification` · `GET /reports/{id}/verification` | reviewer+ |
| Authority | `GET /authority/overview` · `GET /authority/reports` · `GET /authority/reports/{id}` · `POST /authority/incidents/{id}/assign` · `POST /authority/incidents/{id}/notes` · `GET /authority/audit` | reviewer+ |
| Alerts (official) | `GET /authority/alerts` · `POST /authority/alerts` · `POST /authority/alerts/{id}/end` | coordinator+ |
| Demo data | `GET /authority/demo` · `POST /authority/demo/seed` · `POST /authority/demo/clear` | coordinator+ |
| Alerts (public) | `GET /alerts` · `GET /alerts/active` · `GET /alerts/area` · `GET /alerts/{id}` | public |
| Environment | `GET /environmental-data` · `/latest` · `/stations` · `/stations/{id}` · `/series` · `/area-summary` · `/grid` | public |
| Weather | `GET /weather/status` · `/current` · `/forecast` · `/tiles/{layer}/{z}/{x}/{y}.png` | public (key stays on server) |
| Map | `GET /locations/search` · `/locations/{id}` · `/map/layers` · `/map/features` · `/map/summary` | public |
| Help points | `GET /help-points?west&south&east&north` | public (cached, bundled fallback) |
| Sources | `GET /sources` · `GET /sources/{id}/runs` · `POST /sources/{id}/ingest` | public / admin |
| Health | `GET /health/live` · `GET /health/ready` | public |

Full field-level reference: [reference/api.md](../reference/api.md).

## 6. Key sequences

### 6.1 Submitting a report (offline-safe)

```mermaid
sequenceDiagram
  actor P as Person
  participant UI as Community app
  participant OB as Outbox (localStorage)
  participant API as API
  participant DB as Database
  P->>UI: Choose hazard, location, details
  UI->>UI: classify.js suggests hazard type (shows matched words)
  P->>UI: Send
  UI->>OB: Save report + idempotency key (state: queued)
  alt online
    UI->>API: POST /reports (Idempotency-Key)
    API->>DB: Insert report + history row (one transaction)
    DB-->>API: id, report_number
    API-->>UI: 201 receipt (received · unverified · new)
    UI->>OB: Move to "My reports" as received
  else offline or timeout
    UI-->>P: "Saved on your phone. We will send it when you are back online."
    Note over UI,API: On reconnect the same key is replayed. The server returns the original receipt (200), never a duplicate.
  end
```

### 6.2 Review and verification

```mermaid
sequenceDiagram
  actor R as Reviewer
  participant OC as Console
  participant API as API
  participant DB as Database
  R->>OC: Open case from review queue
  OC->>API: GET /authority/reports/{id}
  API->>DB: Report + history + nearby reports (10 km, ±72 h) + forecast
  API->>API: similarity.py: possible duplicates with reasons
  API-->>OC: Case file + evidence signals (no risk score)
  R->>OC: Start review
  OC->>API: POST /reports/{id}/status {verification: under_review}
  R->>OC: Verify, with method + note
  OC->>API: POST /reports/{id}/verification
  API->>DB: verification_record + history + audit_log
  API-->>OC: Updated case
  Note over OC: The reporter sees the new status in "My reports"
```

### 6.3 Sending a district alert

```mermaid
sequenceDiagram
  actor C as Coordinator
  participant OC as Console
  participant API as API
  participant DB as Database
  participant CA as Community app (every phone in the district)
  C->>OC: Pick template, edit text and actions, preview exactly as the public will see it
  OC->>API: POST /authority/alerts
  API->>DB: Insert alert (active) + audit_log
  loop every 20 s while visible, and when the app comes back to the screen
    CA->>API: GET /alerts/active?district=…
  end
  API-->>CA: Active alerts
  CA->>CA: Unseen alert → full-screen takeover (phone vibrates)
  CA->>CA: "I understand" → stored in alertsSeen; home keeps a banner
  C->>OC: End alert with reason
  OC->>API: POST /authority/alerts/{id}/end
```

### 6.4 Weather ingestion

```mermaid
sequenceDiagram
  participant SCH as Scheduler / cold start
  participant ING as Open-Meteo adapter
  participant OM as Open-Meteo
  participant DB as Database
  SCH->>ING: Run for each district centre
  ING->>DB: ingestion_run (started)
  ING->>OM: GET hourly precipitation forecast
  OM-->>ING: Series with units and valid times
  ING->>ING: Validate, normalise, deduplicate
  ING->>DB: Upsert observations, run counts, source health
  Note over DB: freshness.py marks values fresh / stale / unknown from ingestion time
```

## 7. Security

| Concern | Control |
|---|---|
| Passwords | scrypt hashes with a random salt; never logged |
| Sessions | HMAC-SHA256 signed, expiring tokens; stored in `sessionStorage` so they end with the tab |
| Roles | `reviewer` (review, notes) < `coordinator` (alerts, assignments) < `admin` (sources) |
| Abuse | Per-client rate limit (real client IP behind Vercel's proxy) |
| Secrets | Only in server environment variables; OpenWeather tiles are proxied so the key never reaches the browser |
| Public privacy | Public feed rounds coordinates and hides reporter identity |
| Demo mode | `DEMO_OPEN_ACCESS` signs visitors in as a fixed demo coordinator; forced off when `APP_ENV=production` |
| Accountability | Every write action creates an `audit_log` row (actor, role, action, entity, details) |
