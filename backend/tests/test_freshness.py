from datetime import datetime, timedelta, timezone

from app.services.freshness import freshness_state


def test_freshness_is_source_interval_specific():
    now=datetime.now(timezone.utc)
    assert freshness_state(now,60)=="fresh"
    assert freshness_state(now-timedelta(hours=2),60)=="delayed"
    assert freshness_state(now-timedelta(hours=4),60)=="stale"
    assert freshness_state(now,None)=="unknown"


def test_naive_time_is_treated_as_utc():
    assert freshness_state(datetime.now(timezone.utc).replace(tzinfo=None),60)=="fresh"
