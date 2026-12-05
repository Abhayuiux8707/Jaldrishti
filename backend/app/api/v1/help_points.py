"""Nearest-help points (hospitals, clinics, police, fire stations, shelters) from OpenStreetMap via Overpass.

Fetched server-side with mirror fallback and saved to a local cache, so phones get them quickly and they keep
working when Overpass is busy or the network is poor. Data is community-mapped and may be incomplete."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import httpx
from app.core.config import settings
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/help-points", tags=["help points"])
BUNDLED_DIR = Path(__file__).resolve().parents[2] / "data" / "help_points"  # snapshot shipped with the app, used if Overpass is unreachable
CACHE_DIR = Path(settings.help_cache_dir) if settings.help_cache_dir else Path(__file__).resolve().parents[3] / "cache" / "help_points"
MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
MAX_AGE_HOURS = 24 * 7


def _kind(tags: dict) -> str:
    a = tags.get("amenity")
    return "health" if a in ("hospital", "clinic") else "police" if a == "police" else "fire" if a == "fire_station" else "shelter"


def fetch_points(south: float, west: float, north: float, east: float) -> dict:
    bbox = f"{south},{west},{north},{east}"
    query = (f'[out:json][timeout:25];(nwr["amenity"~"^(hospital|clinic|police|fire_station)$"]({bbox});'
             f'nwr["emergency"="assembly_point"]({bbox});nwr["social_facility"="shelter"]({bbox}););out center 400;')
    errors = []
    for url in MIRRORS:
        try:
            r = httpx.post(url, data={"data": query}, headers={"User-Agent": "JALDRISHTI/0.1 (community disaster reporting prototype)"}, timeout=35)
            if r.status_code != 200 or not r.headers.get("content-type", "").startswith("application/json"):
                errors.append(f"{url.split('/')[2]}: HTTP {r.status_code}"); continue
            points = []
            for e in r.json().get("elements", []):
                lat = e.get("lat", e.get("center", {}).get("lat")); lon = e.get("lon", e.get("center", {}).get("lon"))
                if lat is None: continue
                t = e.get("tags", {})
                points.append({"id": f"{e['type']}/{e['id']}", "lat": lat, "lon": lon, "kind": _kind(t), "name": t.get("name") or t.get("name:en"), "phone": t.get("phone") or t.get("contact:phone")})
            return {"points": points, "fetched_at": datetime.now(timezone.utc).isoformat(), "provider": url.split("/")[2]}
        except (httpx.HTTPError, ValueError) as exc:
            errors.append(f"{url.split('/')[2]}: {type(exc).__name__}")
    raise RuntimeError("; ".join(errors))


@router.get("")
def help_points(west: float = Query(..., ge=-180, le=180), south: float = Query(..., ge=-90, le=90), east: float = Query(..., ge=-180, le=180), north: float = Query(..., ge=-90, le=90), refresh: bool = False):
    key = hashlib.sha1(f"{south:.3f},{west:.3f},{north:.3f},{east:.3f}".encode()).hexdigest()[:16]
    path = CACHE_DIR / f"{key}.json"
    cached = json.loads(path.read_text("utf-8")) if path.exists() else None
    if cached is None and (BUNDLED_DIR / f"{key}.json").exists():
        cached = json.loads((BUNDLED_DIR / f"{key}.json").read_text("utf-8"))
    if cached and not refresh:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(cached["fetched_at"])).total_seconds() / 3600
        if age < MAX_AGE_HOURS:
            return {"data": cached, "cached": True, "attribution": "© OpenStreetMap contributors (ODbL)"}
    try:
        fresh = fetch_points(south, west, north, east)
        CACHE_DIR.mkdir(parents=True, exist_ok=True); path.write_text(json.dumps(fresh), "utf-8")
        return {"data": fresh, "cached": False, "attribution": "© OpenStreetMap contributors (ODbL)"}
    except RuntimeError as exc:
        if cached:
            return {"data": cached, "cached": True, "stale": True, "attribution": "© OpenStreetMap contributors (ODbL)"}
        raise HTTPException(503, detail={"code": "help_points_unavailable", "message": "OpenStreetMap's Overpass service is busy or unreachable. Try again in a few minutes.", "providers": str(exc)})
