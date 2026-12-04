from app.core.security import hash_password
from app.db.session import get_db
from app.main import app
from app.models import User
from tests.test_api import client, payload  # noqa: F401  (fixture re-export)


def make_user(email, role, name):
    db = next(app.dependency_overrides[get_db]())
    db.add(User(email=email, display_name=name, role=role, password_hash=hash_password("correct-horse-battery")))
    db.commit()


def sign_in(client, email):
    response = client.post("/api/v1/auth/login", json={"email": email, "password": "correct-horse-battery"})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['data']['token']}"}


def submit(client, **kwargs):
    return client.post("/api/v1/reports", json=payload(**kwargs)).json()["data"]["id"]


def test_login_rejects_wrong_password_and_bad_tokens(client):
    make_user("r@example.org", "reviewer", "Rhea Reviewer")
    assert client.post("/api/v1/auth/login", json={"email": "r@example.org", "password": "wrong"}).status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer forged.token"}).status_code == 401
    headers = sign_in(client, "R@Example.org")
    assert client.get("/api/v1/auth/me", headers=headers).json()["data"]["display_name"] == "Rhea Reviewer"


def test_reviewer_verifies_but_cannot_change_response(client):
    make_user("r@example.org", "reviewer", "Rhea Reviewer")
    headers = sign_in(client, "r@example.org")
    report_id = submit(client)
    body = {"result": "under_review", "method": "phone_call", "reason": "Calling the panchayat.", "reviewer_id": "spoofed-name"}
    assert client.post(f"/api/v1/reports/{report_id}/verification", json=body, headers=headers).status_code == 200
    history = client.get(f"/api/v1/reports/{report_id}/history").json()["data"]
    assert history[-1]["new_status"] == "under_review"
    detail = client.get(f"/api/v1/authority/reports/{report_id}", headers=headers).json()
    assert detail["verification_records"][0]["reviewer"] == "Rhea Reviewer"  # body-supplied name ignored
    blocked = client.post(f"/api/v1/reports/{report_id}/status", json={"dimension": "operational", "new_status": "acknowledged", "reason": "Seen."}, headers=headers)
    assert blocked.status_code == 403


def test_coordinator_assigns_notes_and_audit_trail(client):
    make_user("c@example.org", "coordinator", "Chandra Coordinator")
    headers = sign_in(client, "c@example.org")
    report_id = submit(client)
    assert client.post(f"/api/v1/reports/{report_id}/status", json={"dimension": "operational", "new_status": "acknowledged", "reason": "Seen."}, headers=headers).status_code == 200
    assigned = client.post(f"/api/v1/authority/incidents/{report_id}/assign", json={"team": "Block QRT", "note": "Check embankment"}, headers=headers)
    assert assigned.status_code == 200 and "No external dispatch" in assigned.json()["notice"]
    assert client.post(f"/api/v1/authority/incidents/{report_id}/notes", json={"body": "Team en route."}, headers=headers).status_code == 200
    actions = [row["action"] for row in client.get("/api/v1/authority/audit", headers=headers).json()["data"]]
    assert {"auth.signed_in", "report.operational_status_changed", "incident.assigned", "incident.note_added"} <= set(actions)
    queue = client.get("/api/v1/authority/reports?queue=true", headers=headers).json()["data"]
    assert queue[0]["assigned_team"] == "Block QRT"


def test_context_reports_missing_signals_and_nearby(client):
    make_user("r@example.org", "reviewer", "Rhea Reviewer")
    headers = sign_in(client, "r@example.org")
    first = submit(client, location_precision="map_pin", location_source="map_pin", latitude=30.4, longitude=79.3)
    submit(client, location_precision="map_pin", location_source="map_pin", latitude=30.42, longitude=79.31)
    submit(client, location_precision="map_pin", location_source="map_pin", latitude=27.5, longitude=94.6)  # far away
    context = client.get(f"/api/v1/authority/reports/{first}", headers=headers).json()["context"]
    signals = {s["id"]: s for s in context["signals"]}
    assert signals["nearby_reports"]["value"] == 1
    assert signals["rain_forecast"]["state"] == "missing"
    assert signals["river_gauge"]["state"] == "not_connected"
    overview = client.get("/api/v1/authority/overview", headers=headers).json()["data"]
    assert overview["total_reports"] == 3 and overview["awaiting_review"] == 3


def test_authority_routes_require_sign_in(client):
    assert client.get("/api/v1/authority/overview").status_code == 401
    assert client.get("/api/v1/authority/audit").status_code == 401


def test_similarity_scores_close_matching_reports():
    from datetime import datetime, timezone
    from types import SimpleNamespace as R
    from app.services.similarity import similar
    t = datetime(2026, 1, 1, tzinfo=timezone.utc)
    base = R(id=1, report_number="A", title="flooding", description="water over the road near the market", category="flooding", created_at=t, district="X", verification_state="unverified")
    twin = R(id=2, report_number="B", title="flooding", description="road near market under water", category="flooding", created_at=t, district="X", verification_state="unverified")
    other = R(id=3, report_number="C", title="landslide", description="rocks fell on hillside", category="landslide", created_at=t, district="Y", verification_state="unverified")
    out = similar(base, [twin, other], lambda c: 0.5 if c.id == 2 else None, lambda r: r.created_at)
    assert [o["report_number"] for o in out] == ["B"]
    assert "same hazard type" in out[0]["reasons"]


def test_every_public_category_can_be_submitted(client):
    from app.schemas import CATEGORIES
    for i, category in enumerate(CATEGORIES):
        r = client.post("/api/v1/reports", json={"category": category, "description": "Test", "country_code": "IN", "district": "Chamoli", "location_precision": "area_label", "location_source": "unknown"}, headers={"Idempotency-Key": f"cat-test-{i}-{category}"})
        assert r.status_code in (200, 201), (category, r.text)


def test_weather_endpoints_report_missing_key_honestly(client, monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "openweather_api_key", "")
    assert client.get("/api/v1/weather/status").json()["configured"] is False
    r = client.get("/api/v1/weather/current", params={"lat": 30.4, "lon": 79.3})
    assert r.status_code == 503
    assert client.get("/api/v1/weather/tiles/not_a_layer/1/0/0.png").status_code == 404


def test_coordinator_issues_and_ends_a_district_alert(client):
    headers = _login(client)
    r = client.post("/api/v1/authority/alerts", json={"district": "Chamoli", "severity": "warning", "category": "flash-flood", "title": "Flash flood warning", "description": "Move away from the river now.", "actions": ["Go to higher ground"], "valid_hours": 6}, headers=headers)
    assert r.status_code == 201, r.text
    alert = r.json()["data"]
    assert alert["district"] == "Chamoli" and alert["state"] == "active" and alert["issued_by"]
    active = client.get("/api/v1/alerts/active", params={"district": "Chamoli"}).json()["data"]
    assert any(a["id"] == alert["id"] for a in active)
    assert not any(a["id"] == alert["id"] for a in client.get("/api/v1/alerts/active", params={"district": "Dhemaji"}).json()["data"])
    assert client.post(f"/api/v1/authority/alerts/{alert['id']}/end", json={"reason": "River falling"}, headers=headers).status_code == 200
    assert not any(a["id"] == alert["id"] for a in client.get("/api/v1/alerts/active").json()["data"])


def test_demo_seed_and_clear_are_labelled_and_reversible(client):
    headers = _login(client)
    r = client.post("/api/v1/authority/demo/seed", headers=headers)
    assert r.status_code == 200, r.text
    rows = client.get("/api/v1/authority/reports", params={"page_size": 200}, headers=headers).json()["data"]
    demo = [x for x in rows if x["source_type"] == "demo"]
    assert len(demo) >= 30 and all(x["report_number"].startswith("DEMO-") for x in demo)
    assert client.post("/api/v1/authority/demo/seed", headers=headers).status_code == 409
    assert client.post("/api/v1/authority/demo/clear", headers=headers).status_code == 200
    rows = client.get("/api/v1/authority/reports", params={"page_size": 200}, headers=headers).json()["data"]
    assert not [x for x in rows if x["source_type"] == "demo"]


def _login(client):
    import uuid
    email = f"coord-{uuid.uuid4().hex[:6]}@example.org"
    make_user(email, "coordinator", "Test Coordinator")
    return sign_in(client, email)
