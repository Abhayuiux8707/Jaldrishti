"""OpenWeather, used as a second, independent source next to Open-Meteo.

Everything goes through the server so the API key never reaches a phone or browser. Responses are cached and
upstream calls are capped below the free plan's 60 calls/minute. If no key is configured the endpoints say so
plainly (503 "not configured") and the apps hide the OpenWeather features."""
import struct
import threading
import time
import zlib
from collections import deque
from datetime import datetime, timezone
from pathlib import Path

import httpx
from fastapi import APIRouter, HTTPException, Query, Response

from app.core.config import settings

router = APIRouter(prefix="/weather", tags=["weather (OpenWeather)"])
API = "https://api.openweathermap.org/data/2.5"
TILES = "https://tile.openweathermap.org/map"
LAYERS = {"precipitation_new", "clouds_new", "wind_new", "temp_new", "pressure_new"}
SOURCE = "OpenWeather"
ATTRIBUTION = "Weather data © OpenWeather (openweathermap.org), ODbL"
TILE_DIR = Path(__file__).resolve().parents[3] / "cache" / "ow_tiles"
TILE_TTL = 10 * 60
# The free plan allows 60 calls/minute. Tiles and data get separate budgets so map browsing can never
# starve the numbers people rely on: 40 + 15 = 55, leaving headroom.
BUDGET = {"tiles": 40, "data": 15}

_calls = {name: deque() for name in BUDGET}
_lock = threading.Lock()
_memo: dict = {}


def _png_chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


# 1×1 transparent PNG, served when a tile can't be fetched so the map just shows no overlay there.
EMPTY_PNG = b"\x89PNG\r\n\x1a\n" + _png_chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)) + _png_chunk(b"IDAT", zlib.compress(b"\x00\x00\x00\x00\x00")) + _png_chunk(b"IEND", b"")


def _key() -> str:
    if not settings.openweather_api_key:
        raise HTTPException(503, "OpenWeather is not configured on this server.")
    return settings.openweather_api_key


def _budget(kind: str) -> bool:
    with _lock:
        now = time.monotonic()
        calls = _calls[kind]
        while calls and now - calls[0] > 60:
            calls.popleft()
        if len(calls) >= BUDGET[kind]:
            return False
        calls.append(now)
        return True


def _get_json(path: str, params: dict, ttl: int):
    key_value = _key()
    memo_key = (path, tuple(sorted(params.items())))
    hit = _memo.get(memo_key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1], hit[0]
    if not _budget("data"):
        if hit: return hit[1], hit[0]
        raise HTTPException(503, "OpenWeather is busy. Try again in a minute.")
    try:
        r = httpx.get(f"{API}/{path}", params={**params, "appid": key_value, "units": "metric"}, timeout=15)
    except httpx.HTTPError:
        if hit: return hit[1], hit[0]
        raise HTTPException(503, "Could not reach OpenWeather.")
    if r.status_code == 401:
        raise HTTPException(503, "The OpenWeather key was refused. New keys can take up to 2 hours to activate.")
    if r.status_code != 200:
        if hit: return hit[1], hit[0]
        raise HTTPException(503, f"OpenWeather answered HTTP {r.status_code}.")
    _memo[memo_key] = (time.time(), r.json())
    return _memo[memo_key][1], _memo[memo_key][0]


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, timezone.utc).isoformat()


@router.get("/status")
def status():
    return {"configured": bool(settings.openweather_api_key), "source": SOURCE, "attribution": ATTRIBUTION, "layers": sorted(LAYERS)}


@router.get("/current")
def current(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    data, fetched = _get_json("weather", {"lat": round(lat, 2), "lon": round(lon, 2)}, ttl=600)
    w = (data.get("weather") or [{}])[0]
    return {"data": {
        "temperature_c": data.get("main", {}).get("temp"), "feels_like_c": data.get("main", {}).get("feels_like"),
        "humidity_pct": data.get("main", {}).get("humidity"), "description": w.get("description"), "condition": w.get("main"), "icon": w.get("icon"),
        "wind_kph": round(data.get("wind", {}).get("speed", 0) * 3.6, 1), "clouds_pct": data.get("clouds", {}).get("all"),
        "rain_1h_mm": data.get("rain", {}).get("1h", 0.0), "place": data.get("name") or None,
        "observed_at": _iso(data["dt"]) if data.get("dt") else None, "fetched_at": _iso(fetched),
        "source": SOURCE, "attribution": ATTRIBUTION,
    }}


@router.get("/forecast")
def forecast(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180), hours: int = Query(24, ge=3, le=120)):
    data, fetched = _get_json("forecast", {"lat": round(lat, 2), "lon": round(lon, 2)}, ttl=1800)
    steps = []
    for x in data.get("list", [])[: max(1, hours // 3)]:
        steps.append({"time": _iso(x["dt"]), "rain_mm": x.get("rain", {}).get("3h", 0.0), "chance_pct": round(x.get("pop", 0) * 100),
                      "temperature_c": x.get("main", {}).get("temp"), "description": (x.get("weather") or [{}])[0].get("description")})
    return {"data": {"step_hours": 3, "steps": steps, "total_rain_mm": round(sum(s["rain_mm"] for s in steps), 1), "fetched_at": _iso(fetched), "source": SOURCE, "attribution": ATTRIBUTION}}


@router.get("/tiles/{layer}/{z}/{x}/{y}.png")
def tile(layer: str, z: int, x: int, y: int):
    if layer not in LAYERS or not (0 <= z <= 12) or not (0 <= x < 2 ** z) or not (0 <= y < 2 ** z):
        raise HTTPException(404, "Unknown tile.")
    path = TILE_DIR / layer / str(z) / str(x) / f"{y}.png"
    headers = {"Cache-Control": "public, max-age=600"}
    if path.exists() and time.time() - path.stat().st_mtime < TILE_TTL:
        return Response(path.read_bytes(), media_type="image/png", headers=headers)
    stale = path.read_bytes() if path.exists() else None
    if not settings.openweather_api_key or not _budget("tiles"):
        return Response(stale or EMPTY_PNG, media_type="image/png", headers={"Cache-Control": "no-store"})
    try:
        r = httpx.get(f"{TILES}/{layer}/{z}/{x}/{y}.png", params={"appid": settings.openweather_api_key}, timeout=15)
        if r.status_code != 200 or not r.headers.get("content-type", "").startswith("image/"):
            raise httpx.HTTPError(f"HTTP {r.status_code}")
    except httpx.HTTPError:
        return Response(stale or EMPTY_PNG, media_type="image/png", headers={"Cache-Control": "no-store"})
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(r.content)
    return Response(r.content, media_type="image/png", headers=headers)
