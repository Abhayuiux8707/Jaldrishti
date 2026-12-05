"""Smoke test for a deployed JALDRISHTI: every request the two apps make, as a first-time visitor would.

  python scripts/smoke_live.py https://jaldrishti-pearl.vercel.app [rounds]

Exits non-zero if anything a visitor would see fails. Uses only the open-demo sign-in (no credentials)."""
import json
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "https://jaldrishti-pearl.vercel.app"
ROUNDS = int(sys.argv[2]) if len(sys.argv) > 2 else 1
API = BASE + "/api/v1"
DISTRICTS = {"Chamoli": (30.4, 79.32, (78.9, 29.9, 80.2, 31.1)), "Dhemaji": (27.48, 94.58, (93.9, 27.1, 95.6, 27.95)), "Sindhupalchok": (27.95, 85.69, (85.3, 27.55, 86.1, 28.3))}
failures = []


def call(path, method="GET", body=None, token=None, expect=200, check=None, label=None):
    url = path if path.startswith("http") else API + path
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})})
    started = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            status, raw = r.status, r.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    except Exception as e:  # network error
        status, raw = 0, str(e).encode()
    ms = round((time.monotonic() - started) * 1000)
    data = None
    try: data = json.loads(raw)
    except Exception: pass
    problem = None
    if status != expect: problem = f"HTTP {status}"
    elif check:
        try: problem = check(data if data is not None else raw)
        except Exception as e: problem = f"check failed: {e}"
    name = label or f"{method} {path[:70]}"
    print(f"{'FAIL' if problem else 'ok  '} {ms:>5} ms  {name}{'  -> ' + problem if problem else ''}", flush=True)
    if problem: failures.append(f"{name}: {problem}")
    return data


def nonempty(key="data", minimum=1):
    return lambda d: None if len(d[key]) >= minimum else f"expected at least {minimum} items, got {len(d[key])}"


for round_no in range(1, ROUNDS + 1):
    print(f"\n== Round {round_no} ==")
    call(BASE + "/", check=lambda b: None if b"<div id=\"root\"" in b or b"root" in b else "no app shell", label="Phone app page")
    call(BASE + "/ops/", check=lambda b: None if b"root" in b else "no app shell", label="Console page")
    call(BASE + "/manifest.webmanifest", label="App manifest")
    call(BASE + "/health/ready", check=lambda d: None if d["database"] == "connected" else "database not connected")
    call("/weather/status")
    since = (datetime.now(timezone.utc) - timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    for name, (lat, lon, (w, s, e, n)) in DISTRICTS.items():
        call(f"/alerts/active?district={name}", label=f"Alerts · {name}")
        reports = call(f"/reports?district={name}&limit=50", check=nonempty(), label=f"Reports · {name}")
        call(f"/environmental-data/series?variable=precipitation&observation_type=forecast&latitude={lat}&longitude={lon}&since={since}&page_size=72", check=nonempty(), label=f"Rain forecast · {name}")
        call(f"/environmental-data/grid?variable=precipitation&hours=24&west={w}&south={s}&east={e}&north={n}", label=f"Rain map · {name}")
        call(f"/weather/current?lat={lat}&lon={lon}", label=f"Weather now · {name}")
        call(f"/weather/forecast?lat={lat}&lon={lon}&hours=24", label=f"OpenWeather forecast · {name}")
        call(f"/help-points?west={w}&south={s}&east={e}&north={n}", check=lambda d: None if len(d["data"]["points"]) > 0 else "no help points", label=f"Find help · {name}")
        call(f"/map/features?west={w}&south={s}&east={e}&north={n}&layer=community-reports&limit=500", label=f"Map features · {name}")
        if reports and reports.get("data"):
            rid = reports["data"][0]["id"]
            call(f"/reports/{rid}", label=f"Open a report · {name}")
    call("/sources", label="Data sources (public)")
    # Console, as a visitor pressing "Sign in" with empty fields
    call("/auth/config", check=lambda d: None if d["data"]["open_access"] else "open demo access is off", label="Console open-demo switch")
    login = call("/auth/login", method="POST", body={}, label="Console sign-in (empty fields)")
    token = (login or {}).get("data", {}).get("token")
    if token:
        call("/auth/me", token=token)
        call("/authority/overview", token=token, check=lambda d: None if d["data"]["total_reports"] >= 40 else "demo data missing")
        q = call("/authority/reports?page_size=40", token=token, check=nonempty(), label="Review queue")
        if q and q.get("data"):
            call(f"/authority/reports/{q['data'][0]['id']}", token=token, label="Open a case file")
        call("/authority/reports?page_size=100", token=token, label="Incident board / live map")
        call("/authority/alerts", token=token, check=nonempty(), label="Community alerts list")
        call("/authority/audit?limit=8", token=token, label="Audit log")
        call("/authority/demo", token=token, label="Demo data status")
    else:
        failures.append("console sign-in returned no token")

print(f"\n{'ALL GOOD' if not failures else str(len(failures)) + ' PROBLEM(S)'}")
for f in failures: print(" -", f)
sys.exit(1 if failures else 0)
