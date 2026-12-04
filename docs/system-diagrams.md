# JALDRISHTI system diagrams

## Architecture

```mermaid
flowchart LR
  C[Community React + UX4G] -->|REST /api/v1| A[FastAPI modular monolith]
  U[Future Authority app] -->|Public feed + protected review| A
  A --> S[Report and lifecycle services]
  A --> G[Geospatial / environmental API]
  A --> D[(PostgreSQL + PostGIS)]
  W[Optional ingestion worker] --> I[Source adapters]
  I -->|forecast requests| O[Open-Meteo]
  I -->|run, source, observations| D
  D --> A
```

## Data flow

```mermaid
sequenceDiagram
  participant UI as Community app
  participant API as FastAPI
  participant DB as PostgreSQL/PostGIS
  participant SRC as Open-Meteo
  UI->>API: POST /reports + idempotency key
  API->>DB: validate, insert report + received history in transaction
  DB-->>API: report UUID and report number
  API-->>UI: persisted receipt (not verified / no responder notification)
  Note over API,DB: Human verification and operations are separate protected state transitions
  API->>SRC: timed forecast request for operator-selected point
  SRC-->>API: model forecast series + units / valid times
  API->>DB: validate, normalize, deduplicate, track run + source health
  UI->>API: GET environmental data / map features
  API->>DB: bounded time or PostGIS spatial query
  DB-->>API: values with source, units, valid time, ingestion time, quality, freshness
```

## Report lifecycle

```mermaid
stateDiagram-v2
  [*] --> Received: API persists report
  state Verification {
    Unverified --> UnderReview: authorized reviewer
    UnderReview --> Verified: attributed human decision
    UnderReview --> Rejected: attributed human decision
    UnderReview --> NeedsInformation: attributed human decision
    UnderReview --> Duplicate: attributed human decision
    NeedsInformation --> UnderReview: reviewer reopens
    Verified --> UnderReview: reviewer reopens
    Rejected --> UnderReview: reviewer reopens
    Duplicate --> UnderReview: reviewer reopens
  }
  state Operations {
    New --> Acknowledged
    New --> Monitoring
    Acknowledged --> Monitoring
    Monitoring --> ResponseInitiated
    Monitoring --> Resolved
    ResponseInitiated --> Monitoring
    ResponseInitiated --> Resolved
    Resolved --> Closed
    Closed --> Monitoring: reason required
  }
  Received --> Unverified
  Received --> New
```

Delivery, verification and operational dimensions remain independent. Each transition appends a history row; verification records preserve reviewer method, rationale, evidence references and revision time.
