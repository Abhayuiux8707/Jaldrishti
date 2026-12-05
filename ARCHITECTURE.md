# Architecture note

JALDRISHTI is a modular monolith: the existing React/Vite Community app calls a versioned FastAPI service, which writes to one PostgreSQL/PostGIS database shared with the future Authority experience. The API enforces the report lifecycle; Authority review and exact coordinates require a configured bearer token. The Community UI receives privacy-filtered report data and never changes verification or response state.

`src/community` owns the existing UX4G-based Community UI. `src/shared/api/client.js` is the single frontend API boundary. When the API is unreachable, the UI shows an explicit unavailable state and never substitutes sample reports. Demo data exists only when a presenter loads it, and it is labelled everywhere. `src/authority` is the authority console: review queue, incident board, live map, community alerts, data sources and audit log.

`backend/app/api/v1` exposes reports, environmental data, alerts, source health/ingestion, map/location, and protected authority review routes. `backend/app/services` holds report lifecycle and freshness rules. SQLAlchemy models use UTC timestamps; PostGIS geography points use EPSG:4326 and GiST indexes. Alembic owns PostgreSQL schema changes. SQLite self-initialisation is only a lightweight local path and does not exercise PostGIS queries.

The Open-Meteo adapter ingests hourly numerical-weather-model forecasts with source attribution and tracked ingestion runs. It does not produce official alerts, river gauge observations, or risk decisions. Other data source tables, API contracts, field mappings, environmental readiness, and lifecycle diagrams are in `docs/`.

See `README.md` for startup commands and `docs/reference/api.md` for current endpoint behavior. Production deployment still needs managed secrets, a supported PostGIS host, identity provisioning for authority reviewers, media storage/retention, operating procedures, and validation with regional disaster-management stakeholders.
