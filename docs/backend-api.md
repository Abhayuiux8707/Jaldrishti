# Backend API contract (v1)

Base URL: `http://localhost:8001/api/v1`. Interactive OpenAPI is generated at `http://localhost:8001/docs`; schema JSON is at `http://localhost:8001/openapi.json`. JSON errors use `error.code`, `error.message`, `error.request_id`, and optional `error.details`. Successful collection responses use `data` and pagination metadata where applicable.

## Health

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /health/live` | Public | Process is running. |
| `GET /health/ready` | Public | Checks database connectivity and PostGIS when PostgreSQL is configured. |
| `GET /health` | Public | Readiness alias. |

## Community reports

| Method and path | Access | Behavior |
| --- | --- | --- |
| `POST /reports` | Anonymous | Validates and persists a report; returns `201` and a server receipt. `Idempotency-Key` replays return the original receipt (`200`), conflicting reuse returns `409`. |
| `GET /reports` | Public, privacy-filtered | Filters: `category`, `verification_status`, `operational_status`, `district`, `area`, `since`, `until`, `west/south/east/north`, `latitude/longitude/radius_meters`; `page`, `page_size` (max 100), `sort=newest|oldest`. |
| `GET /reports/{id}` | Public, privacy-filtered | Report fields and three separate lifecycle states. Exact coordinates and precise place text are restricted. |
| `PATCH /reports/{id}` | Authority token | Updates editable report text/location metadata only; it cannot change lifecycle state. |
| `GET /reports/{id}/history` | Public, privacy-filtered | Append-only history; individual authority identifiers are hidden. |
| `POST /reports/{id}/status` | Authority token | Operational state changes only; every transition needs a reason and actor label. Verification changes are rejected here. |
| `POST /reports/{id}/verification` | Authority token | Append-only, reviewer-attributed human decision (`under_review`, `verified`, `rejected`, `needs_more_information`, `duplicate`). Final decisions require a valid prior state. |
| `GET /reports/{id}/verification` | Authority token | Verification records and notes (not public). |

Create body (all fields shown):

```json
{
  "category": "flash-flood",
  "description": "Water entering the public lane.",
  "location_name": "Village market",
  "location_precision": "manual",
  "location_source": "manual",
  "district": "Chamoli",
  "state_or_region": "Uttarakhand",
  "country_code": "IN",
  "observed_at": "2026-11-29T12:00:00Z"
}
```

Coordinate-bearing requests must supply both WGS84 latitude and longitude. The Community UI currently does not send exact coordinates. Anonymous public responses omit them; the authority report endpoints disclose exact fields after bearer-token authentication. Report receipt means persisted by the API; it does not mean verified, resolved, or sent to emergency responders.

Authority operations use `Authorization: Bearer <AUTHORITY_API_TOKEN>`. When the token is blank, all protected operations fail closed. This is one shared development credential, not user identity or role provisioning; reviewer labels in request bodies are attributable audit metadata but are not independently authenticated identities.

## Authority review

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /authority/reports` | Authority token | Paginated review queue; optional `verification_status`; exact coordinates. |
| `GET /authority/reports/{id}` | Authority token | Exact report, private notes, verification records, and full audit history. |

Valid verification path: `unverified → under_review → verified|rejected|needs_more_information|duplicate`; a reviewer may re-open a terminal review state as `under_review`. Valid operational paths are encoded in `app/services/reports.py`; they never overwrite verification state.

## Environmental data, alerts, sources, and map

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /environmental-data` | Public | Paged observations/forecasts filtered by type, variable, source, station, time and bbox. Each row includes units, source attribution, observation/valid time, ingestion time, quality and freshness. |
| `GET /environmental-data/latest` | Public | Latest matching rows, optional variable/type/nearby point. |
| `GET /environmental-data/stations` | Public | Empty with `not_configured` until a station dataset is added. |
| `GET /environmental-data/stations/{id}` | Public | Time series for a persisted station ID. |
| `GET /environmental-data/series` | Public | Variable time series with time/station/nearby filters and paging. |
| `GET /environmental-data/area-summary` | Public | Bounded observation query, not an inferred hazard summary. |
| `GET /alerts`, `/alerts/active`, `/alerts/area`, `/alerts/{id}` | Public | Returns only records from configured alert sources; currently empty and labelled `not_configured`. |
| `GET /sources` | Public | Source metadata/health without credentials. |
| `GET /sources/{id}/runs` | Authority token | Ingestion-run history. |
| `POST /sources/{id}/ingest` | Authority token | Manually fetch one configured Open-Meteo point. |
| `GET /locations/search`, `/locations/{id}` | Public | Imported geographic catalogue only; empty until authoritative boundary/location data are loaded. |
| `GET /map/layers` | Public | Honest layer availability. |
| `GET /map/features` | Public | Bounded GeoJSON; `west/south/east/north`, optional layer and capped feature limit. Community map coordinates are rounded to 0.001°; exact points are authority-only. |
| `GET /map/summary` | Public | Bounded counts for currently stored layer data. |

Forecast freshness is returned as `unknown` until the actual best-match model availability is resolved. This is separate from source request health. Empty states distinguish an unconfigured dataset, source outage, no observations, and a filtered query with no matching rows.

## Frontend field mapping

The maintained field-by-field mapping is in [frontend-backend-mapping.md](frontend-backend-mapping.md). The UI currently integrates only report creation and the backend report feed; alerts, map, environmental panels, AI, identity and media remain explicitly unconnected.
