from datetime import datetime, timezone


def freshness_state(ingested_at: datetime | None, expected_interval_minutes: int | None) -> str:
    if ingested_at is None or expected_interval_minutes is None:
        return "unknown"
    if ingested_at.tzinfo is None:
        ingested_at = ingested_at.replace(tzinfo=timezone.utc)
    age = (datetime.now(timezone.utc) - ingested_at).total_seconds() / 60
    if age <= expected_interval_minutes * 1.5:
        return "fresh"
    if age <= expected_interval_minutes * 3:
        return "delayed"
    return "stale"
