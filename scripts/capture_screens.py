"""Capture every screen of both apps (local dev servers) with headless Edge. python screens.py <root> <out_dir> [filter]"""
import asyncio, base64, json, os, re, subprocess, sys, tempfile, time, urllib.request
import websockets

ROOT, OUT = sys.argv[1], sys.argv[2]
FILTER = sys.argv[3] if len(sys.argv) > 3 else ""
BASE = "http://localhost:5173"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
txt = open(os.path.join(ROOT, "backend", "dev-login.local.txt"), encoding="utf-8").read()
email = re.search(r"Email:\s*(\S+)", txt).group(1); password = re.search(r"Password:\s*(.+)", txt).group(1).strip()


def api(path, body=None, token=None):
    req = urllib.request.Request(BASE + "/api/v1" + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})})
    return json.load(urllib.request.urlopen(req))


login = api("/auth/login", {"email": email, "password": password})["data"]
TOKEN = login["token"]
SESSION = json.dumps({"token": TOKEN, "expires_at": login["expires_at"], "user": login["user"]})
REPORT_ID = api("/reports?district=Chamoli&limit=5")["data"][0]["id"]

PHONE = dict(width=390, height=844, deviceScaleFactor=2, mobile=True)
DESK = dict(width=1440, height=900, deviceScaleFactor=1.25, mobile=False)
HELPERS = """window.__t = (sel, t) => [...document.querySelectorAll(sel)].find(e => (e.innerText || e.getAttribute('aria-label') || '').trim().startsWith(t));
window.__sleep = (ms) => new Promise(r => setTimeout(r, ms));"""
ob = lambda n: f"(async () => {{ for (let i = 0; i < {n}; i++) {{ document.querySelector('.ob-shell .btn-primary')?.click(); await __sleep(500); }} }})()"
click = lambda sel, t: f"(async () => {{ __t('{sel}', '{t}')?.click(); await __sleep(400); }})()"

# (file name, path, prefs overrides, options)
COMMUNITY = [
    ("01-splash", "/#/", {}, {"splash": True}),
    ("02-onboarding-why", "/#/", {"onboarded": False}, {}),
    ("03-onboarding-report", "/#/", {"onboarded": False}, {"js": ob(1)}),
    ("04-onboarding-followup", "/#/", {"onboarded": False}, {"js": ob(2)}),
    ("05-onboarding-alerts", "/#/", {"onboarded": False}, {"js": ob(3)}),
    ("06-onboarding-setup", "/#/", {"onboarded": False}, {"js": ob(4)}),
    ("07-home", "/#/", {}, {}),
    ("08-sos", "/#/", {}, {"js": "window.dispatchEvent(new Event('jaldrishti:sos'))"}),
    ("09-report-what", "/#/report", {}, {}),
    ("10-report-where", "/#/report", {}, {"js": "(async () => { document.querySelector('.choice')?.click(); await __sleep(300); __t('button', 'Continue')?.click(); await __sleep(600); })()"}),
    ("11-map-whats-happening", "/#/map", {}, {}),
    ("12-map-rain-ahead", "/#/map", {}, {"js": click("button", "Rain ahead")}),
    ("13-map-find-help", "/#/map", {}, {"js": click("button", "Find help"), "wait": 5}),
    ("14-map-live-weather", "/#/map", {}, {"js": click("button", "Live weather"), "wait": 5}),
    ("15-prepare", "/#/prepare", {}, {}),
    ("16-ask-jaldrishti", "/#/assistant", {}, {}),
    ("17-community-reports", "/#/reports", {}, {}),
    ("18-report-detail", f"/#/reports/{REPORT_ID}", {}, {}),
    ("19-my-reports", "/#/mine", {}, {}),
    ("20-settings", "/#/settings", {}, {}),
    ("21-get-help", "/#/help", {}, {}),
    ("22-dark-mode-home", "/#/", {"theme": "dark"}, {}),
]
ALERT_SHOTS = [
    ("23-home-with-alert", "/#/", {}, {}),
    ("24-alert-takeover", "/#/", {}, {"unseen": True}),
]
CONSOLE = [
    ("01-sign-in", "/ops/#/ops/overview", {}, {"nosession": True}),
    ("02-overview", "/ops/#/ops/overview", {}, {}),
    ("03-review-queue", "/ops/#/ops/queue", {}, {}),
    ("04-case-file", "/ops/#/ops/queue", {}, {"js": "(async () => { document.querySelector('.queue-scroll .list-item')?.click(); await __sleep(1200); })()"}),
    ("05-incident-board", "/ops/#/ops/incidents", {}, {}),
    ("06-community-alerts", "/ops/#/ops/alerts", {}, {}),
    ("07-live-map", "/ops/#/ops/map", {}, {}),
    ("08-data-sources", "/ops/#/ops/sources", {}, {}),
    ("09-audit-log", "/ops/#/ops/audit", {}, {}),
]
CONSOLE_MOBILE_EXTRA = [("10-navigation-menu", "/ops/#/ops/overview", {}, {"js": "(async () => { document.querySelector('.o-menu-btn')?.click(); await __sleep(500); })()"})]


async def main():
    profile = tempfile.mkdtemp(prefix="edge-screens-")
    proc = subprocess.Popen([EDGE, "--headless=new", "--remote-debugging-port=9335", f"--user-data-dir={profile}", "--hide-scrollbars", "--mute-audio", "about:blank"])
    try:
        for _ in range(50):
            try: tabs = json.load(urllib.request.urlopen("http://127.0.0.1:9335/json")); break
            except Exception: time.sleep(0.2)
        ws_url = next(t["webSocketDebuggerUrl"] for t in tabs if t["type"] == "page")
        async with websockets.connect(ws_url, max_size=80_000_000) as ws:
            n = 0
            async def cmd(method, **params):
                nonlocal n; n += 1; my = n
                await ws.send(json.dumps({"id": my, "method": method, "params": params}))
                while True:
                    msg = json.loads(await ws.recv())
                    if msg.get("id") == my:
                        if "error" in msg: raise RuntimeError(f"{method}: {msg['error']}")
                        return msg.get("result", {})

            async def shoot(folder, name, path, metrics, over, opt, seen_ids):
                if FILTER and FILTER not in f"{folder}/{name}": return
                os.makedirs(os.path.join(OUT, folder), exist_ok=True)
                await cmd("Emulation.setDeviceMetricsOverride", **metrics)
                await cmd("Page.navigate", url=BASE + "/ops/"); await asyncio.sleep(1.0)
                prefs = {"theme": "light", "textSize": "medium", "language": "en", "region": "chamoli", "onboarded": True, **over}
                setup = ("sessionStorage.clear();" + ("" if opt.get("nosession") else f"sessionStorage.setItem('jaldrishti.ops.session', {json.dumps(SESSION)});")
                         + ("" if opt.get("splash") else "sessionStorage.setItem('jaldrishti.splashShown', '1');")
                         + f"localStorage.setItem('jaldrishti.prefs.v2', {json.dumps(json.dumps(prefs))});"
                         + f"localStorage.setItem('jaldrishti.alertsSeen.v1', {json.dumps(json.dumps([] if opt.get('unseen') else seen_ids))});")
                await cmd("Runtime.evaluate", expression=setup)
                await cmd("Page.navigate", url=BASE + path); await asyncio.sleep(0.4); await cmd("Page.reload")
                if opt.get("splash"):
                    await asyncio.sleep(0.7)
                    await cmd("Runtime.evaluate", expression="document.querySelectorAll('.splash-center, .splash-logo, .splash-bar span').forEach(e => e.style.animation = 'none')")
                else:
                    await asyncio.sleep(opt.get("wait", 4.5))
                    await cmd("Runtime.evaluate", expression=HELPERS)
                    if opt.get("js"):
                        await cmd("Runtime.evaluate", expression=opt["js"], awaitPromise=True); await asyncio.sleep(1.5)
                shot = await cmd("Page.captureScreenshot", format="png")
                open(os.path.join(OUT, folder, name + ".png"), "wb").write(base64.b64decode(shot["data"]))
                print("saved", folder, name, flush=True)

            await cmd("Page.enable")
            active = [a["id"] for a in api("/alerts/active?district=Chamoli")["data"]]
            for folder, metrics in (("community-mobile", PHONE), ("community-desktop", DESK)):
                for s in COMMUNITY: await shoot(folder, *s[:2], metrics, s[2], s[3], active)
            for folder, metrics, extra in (("console-desktop", DESK, []), ("console-mobile", PHONE, CONSOLE_MOBILE_EXTRA)):
                for s in CONSOLE + extra: await shoot(folder, *s[:2], metrics, s[2], s[3], active)
            # Alert screens: one demo flash-flood warning, ended again afterwards
            alert = api("/authority/alerts", {"district": "Chamoli", "severity": "warning", "category": "flash-flood", "title": "Flash flood warning: move away from rivers",
                                              "description": "Water levels are rising fast in rivers and streams in Chamoli. A flash flood may reach low-lying areas within the hour.",
                                              "actions": ["Move to higher ground now", "Do not cross moving water on foot or by vehicle", "Help elderly neighbours and children move first", "Call 112 if anyone is trapped"],
                                              "valid_hours": 6, "demo": True}, TOKEN)["data"]
            try:
                for folder, metrics in (("community-mobile", PHONE), ("community-desktop", DESK)):
                    for s in ALERT_SHOTS: await shoot(folder, *s[:2], metrics, s[2], s[3], [alert["id"]])
                await shoot("console-desktop", "06-community-alerts", "/ops/#/ops/alerts", DESK, {}, {}, [alert["id"]])
                await shoot("console-mobile", "06-community-alerts", "/ops/#/ops/alerts", PHONE, {}, {}, [alert["id"]])
            finally:
                api(f"/authority/alerts/{alert['id']}/end", {"reason": "Screenshot run finished"}, TOKEN)
    finally:
        proc.kill()

asyncio.run(main())
