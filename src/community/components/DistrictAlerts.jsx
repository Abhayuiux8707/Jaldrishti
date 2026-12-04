import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Phone } from 'lucide-react';
import { getActiveAlerts } from '../../shared/api/client.js';
import { ALERT_LEVEL, AlertNotice } from '../../shared/alerts.jsx';
import { navigate } from '../../shared/router.js';

/* Alerts from district officials, for the person's chosen district.
   Checked every 20 s while the app is open. A new alert takes over the screen once (with sound and
   vibration), then lives on the Home screen until officials end it or it expires. Saved for offline. */

const SEEN = 'jaldrishti.alertsSeen.v1';
const CACHE = 'jaldrishti.alertsCache.v1';
const POLL_MS = 20000;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let state = { items: [], status: 'loading', checkedAt: null, district: null };
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(state));

async function poll(district) {
  try {
    const r = await getActiveAlerts(district);
    state = { items: r.data, status: 'ready', checkedAt: new Date(), district };
    try { localStorage.setItem(CACHE, JSON.stringify({ district, items: r.data, at: Date.now() })); } catch { /* optional */ }
  } catch {
    const c = read(CACHE, null);
    state = { ...state, items: c?.district === district ? c.items.filter((a) => !a.valid_until || new Date(a.valid_until) > new Date()) : [], status: 'offline', district };
  }
  emit();
}

export function useDistrictAlerts(district) {
  const [s, setS] = useState(state);
  useEffect(() => { listeners.add(setS); return () => listeners.delete(setS); }, []);
  useEffect(() => {
    poll(district);
    const t = setInterval(() => document.visibilityState === 'visible' && poll(district), POLL_MS);
    const vis = () => document.visibilityState === 'visible' && poll(district);
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [district]);
  return s;
}

let ctx;
function chime(level) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const seq = level === 'warning' ? [880, 587, 880, 587, 880] : level === 'watch' ? [784, 523, 784] : [659, 880];
    seq.forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + i * 0.28;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.27); });
  } catch { /* audio unavailable */ }
}

/** Full-screen sheet for an alert the person hasn't seen yet. */
export function AlertTakeover({ district, emergencyNumber = '112' }) {
  const { items } = useDistrictAlerts(district);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const onOpen = (e) => setOpen(e.detail);
    window.addEventListener('jaldrishti:open-alert', onOpen);
    return () => window.removeEventListener('jaldrishti:open-alert', onOpen);
  }, []);
  useEffect(() => {
    if (open) return;
    const seen = read(SEEN, []);
    const fresh = items.find((a) => !seen.includes(a.id));
    if (fresh) {
      setOpen(fresh);
      chime(fresh.severity);
      try { navigator.vibrate?.(fresh.severity === 'warning' ? [400, 150, 400, 150, 400] : [250, 120, 250]); } catch { /* */ }
    }
  }, [items, open]);
  if (!open) return null;
  const L = ALERT_LEVEL[open.severity] ?? ALERT_LEVEL.advisory;
  const close = () => { try { localStorage.setItem(SEEN, JSON.stringify([...read(SEEN, []), open.id].slice(-50))); } catch { /* */ } setOpen(null); };
  return <div className={`alert-takeover tone-${L.tone}`} role="alertdialog" aria-modal="true" aria-labelledby="takeover-title">
    <div className="alert-takeover-card">
      <div className="alert-takeover-head"><span className="alert-takeover-icon"><L.icon aria-hidden="true" /></span><span className="stack"><span className="t-xs alert-takeover-eyebrow">{L.label} for {open.district ?? district}</span><span id="takeover-title" className="alert-takeover-title">{L.help}</span></span></div>
      <AlertNotice alert={open} />
      <div className="alert-takeover-actions">
        <button type="button" className="btn btn-primary btn-lg btn-block" onClick={close}>I understand</button>
        <div className="row gap-2">
          <a className="btn btn-lg grow" href={`tel:${emergencyNumber}`}><Phone aria-hidden="true" />Call {emergencyNumber}</a>
          <button type="button" className="btn btn-lg grow" onClick={() => { close(); navigate('prepare'); }}><BookOpenCheck aria-hidden="true" />Safety steps</button>
        </div>
      </div>
    </div>
  </div>;
}

export const openAlert = (a) => window.dispatchEvent(new CustomEvent('jaldrishti:open-alert', { detail: a }));
