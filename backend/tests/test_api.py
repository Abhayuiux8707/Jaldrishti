import os
import uuid
import asyncio

import pytest
import httpx
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["AUTHORITY_API_TOKEN"] = "test-token"

from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.ingestion.runner import get_or_create_source
from app.main import app
import app.main as main_module


class SyncASGIClient:
    """Small synchronous adapter around HTTPX ASGITransport (works on Windows and newer Starlette)."""
    def request(self, method, path, **kwargs):
        async def send():
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
                return await client.request(method, path, **kwargs)
        return asyncio.run(send())

    def get(self, path, **kwargs): return self.request("GET", path, **kwargs)
    def post(self, path, **kwargs): return self.request("POST", path, **kwargs)
    def patch(self, path, **kwargs): return self.request("PATCH", path, **kwargs)


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    monkeypatch.setattr(main_module, "engine", engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(engine)
    with TestingSession() as db: get_or_create_source(db)

    def override_db():
        with TestingSession() as db: yield db

    app.dependency_overrides[get_db] = override_db
    monkeypatch.setattr(settings, "authority_api_token", "test-token")
    yield SyncASGIClient()
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def payload(**kwargs):
    data = {"category": "flash-flood", "description": "Water reported in a public lane.", "location_name": "Example market", "location_precision": "manual", "location_source": "manual", "country_code": "IN"}
    data.update(kwargs)
    return data


def test_health_and_database_readiness(client):
    assert client.get("/health/live").json()["status"] == "live"
    assert client.get("/health/ready").status_code == 200


def test_report_receipt_list_and_history(client):
    result = client.post("/api/v1/reports", json=payload(), headers={"Idempotency-Key": "first-submit"})
    assert result.status_code == 201
    report = result.json()["data"]
    assert result.json()["receipt"]["persisted"] is True
    assert report["delivery_state"] == "received"
    assert report["verification_state"] == "unverified"
    assert report["latitude"] is None
    assert client.get(f"/api/v1/reports/{report['id']}").json()["data"]["id"] == report["id"]
    history = client.get(f"/api/v1/reports/{report['id']}/history").json()["data"]
    assert [item["new_status"] for item in history] == ["received"]


def test_idempotency_and_conflict(client):
    first = client.post("/api/v1/reports", json=payload(), headers={"Idempotency-Key": "same"})
    replay = client.post("/api/v1/reports", json=payload(), headers={"Idempotency-Key": "same"})
    conflict = client.post("/api/v1/reports", json=payload(description="different"), headers={"Idempotency-Key": "same"})
    assert first.status_code == 201 and replay.status_code == 200
    assert first.json()["data"]["id"] == replay.json()["data"]["id"]
    assert conflict.status_code == 409


def test_coordinate_validation_and_public_location_privacy(client):
    assert client.post("/api/v1/reports", json=payload(latitude=91, longitude=80)).status_code == 422
    assert client.post("/api/v1/reports", json=payload(latitude=30)).status_code == 422
    exact = client.post("/api/v1/reports", json=payload(latitude=30.5, longitude=79.5, location_precision="gps", location_source="gps"))
    assert exact.status_code == 201
    assert exact.json()["data"]["latitude"] is None


def test_filters_pagination_and_bbox(client):
    client.post("/api/v1/reports", json=payload(latitude=30.5, longitude=79.5, location_precision="gps", location_source="gps"))
    response = client.get("/api/v1/reports?category=flash-flood&page=1&page_size=1&west=79&south=30&east=80&north=31")
    assert response.status_code == 200
    assert response.json()["pagination"]["total"] == 1
    assert response.json()["pagination"]["page_size"] == 1


def test_combined_district_region_area_filter(client):
    client.post("/api/v1/reports", json=payload(district="Chamoli", state_or_region="Uttarakhand"))
    results = client.get("/api/v1/reports?area=Chamoli%2C%20Uttarakhand")
    assert results.status_code == 200
    assert results.json()["pagination"]["total"] == 1


def test_authority_verification_and_separate_operational_state(client):
    report = client.post("/api/v1/reports", json=payload()).json()["data"]
    path = f"/api/v1/reports/{report['id']}"
    assert client.post(path+"/verification", json={"result":"under_review","method":"field review","reviewer_id":"reviewer-1","reason":"Review started"}).status_code == 401
    auth = {"Authorization":"Bearer test-token"}
    assert client.post(path+"/verification", json={"result":"under_review","method":"field review","reviewer_id":"reviewer-1","reason":"Review started"},headers=auth).status_code == 200
    assert client.post(path+"/verification", json={"result":"verified","method":"official call","reviewer_id":"reviewer-1","reason":"Confirmed independently"},headers=auth).status_code == 200
    current = client.get(path).json()["data"]
    assert current["verification_state"] == "verified"
    assert current["operational_state"] == "new"
    status_update = client.post(path+"/status", json={"dimension":"operational","new_status":"monitoring","reason":"Monitoring requested","changed_by":"reviewer-1"},headers=auth)
    assert status_update.json()["data"]["operational_state"] == "monitoring"
    assert len(client.get(path+"/history").json()["data"]) == 4


def test_invalid_transition_rejected(client):
    report=client.post("/api/v1/reports",json=payload()).json()["data"]
    response=client.post(f"/api/v1/reports/{report['id']}/status",json={"dimension":"operational","new_status":"closed","reason":"Invalid skip","changed_by":"reviewer"},headers={"Authorization":"Bearer test-token"})
    assert response.status_code==409


def test_map_and_alert_empty_states_are_honest(client):
    features=client.get("/api/v1/map/features?west=75&south=25&east=95&north=40").json()
    assert features["type"]=="FeatureCollection" and features["features"]==[]
    empty = client.get("/api/v1/alerts/active").json()
    assert empty["data"] == [] and empty["feeds"] == {"district_officials": "connected", "national_warnings": "not_connected"}
    environmental = client.get("/api/v1/environmental-data").json()
    assert environmental["data"] == []
    assert environmental["query"]["state"] == "dataset_not_configured"


def test_unknown_report_patch_requires_authority(client):
    assert client.patch(f"/api/v1/reports/{uuid.uuid4()}",json={"title":"change"}).status_code==401
