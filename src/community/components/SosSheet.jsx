import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock3, Loader2, MapPin, Megaphone, Phone, Share2, X } from 'lucide-react';
import { enqueue, flushOutbox } from '../../shared/offline/store.js';
import { navigate } from '../../shared/router.js';
import { Scene } from '../../design/illustrations.jsx';

/* SOS: the fastest paths, in order of usefulness — call, send a one-tap report with location, share location,
   or make a loud signal. Calling is always first because a report is not a rescue request. */
const QUICK = [
  { category: 'people-at-risk', title: 'People in danger', sub: 'Trapped, injured or cut off', scene: 'people', text: 'SOS: people in danger here.' },
  { category: 'flash-flood', title: 'Water rising fast', sub: 'Flash flood or river surge', scene: 'flash-flood', text: 'SOS: water rising fast here.' },
  { category: 'landslide', title: 'Landslide', sub: 'Slope failing or road buried', scene: 'landslide', text: 'SOS: landslide here.' },
];
const HOLD_MS = 1200;

function getPosition(timeout = 9000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }), () => resolve(null), { enableHighAccuracy: true, timeout, maximumAge: 60000 });
  });
}

function HoldToCall({ number, label }) {
  const [progress, setProgress] = useState(0);
  const raf = useRef(0); const start = useRef(0);
  const begin = (e) => { e.preventDefault(); start.current = performance.now(); navigator.vibrate?.(20); const tick = (t) => { const p = Math.min(1, (t - start.current) / HOLD_MS); setProgress(p); if (p >= 1) { navigator.vibrate?.([60, 40, 60]); window.location.href = `tel:${number}`; setTimeout(() => setProgress(0), 600); return; } raf.current = requestAnimationFrame(tick); }; raf.current = requestAnimationFrame(tick); };
  const cancel = () => { cancelAnimationFrame(raf.current); setProgress(0); };
  const C = 2 * Math.PI * 70;
  return <div className="sos-call">
    <button type="button" className="sos-ring" onPointerDown={begin} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') window.location.href = `tel:${number}`; }} aria-label={`Call ${number}, ${label}. Press and hold, or press Enter`}>
      <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="70" className="sos-ring-track" /><circle cx="80" cy="80" r="70" className="sos-ring-fill" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - progress) }} /></svg>
      <span className="sos-ring-core"><Phone aria-hidden="true" /><strong>{number}</strong><span>{progress > 0 ? 'Keep holding…' : 'Hold to call'}</span></span>
    </button>
    <span className="sos-call-label">{label}</span>
  </div>;
}

function useAlarm() {
  const ctx = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => () => ctx.current?.close(), []);
  function toggle() {
    if (on) { ctx.current?.close(); ctx.current = null; setOn(false); return; }
    const ac = new (window.AudioContext || window.webkitAudioContext)(); const osc = ac.createOscillator(); const gain = ac.createGain(); const lfo = ac.createOscillator(); const lfoGain = ac.createGain();
    osc.type = 'square'; osc.frequency.value = 2900; lfo.frequency.value = 3; lfoGain.gain.value = 600; lfo.connect(lfoGain).connect(osc.frequency); gain.gain.value = 0.6;
    osc.connect(gain).connect(ac.destination); osc.start(); lfo.start(); ctx.current = ac; setOn(true);
  }
  return [on, toggle];
}

export default function SosSheet({ open, onClose, region }) {
  const [quick, setQuick] = useState(null);
  const [alarm, toggleAlarm] = useAlarm();
  const nepal = region.country === 'NP';
  useEffect(() => { if (!open) { setQuick(null); if (alarm) toggleAlarm(); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return undefined; const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; }; }, [open, onClose]);
  if (!open) return null;

  async function sendQuick(q) {
    setQuick({ q, phase: 'locating' });
    const pos = await getPosition();
    setQuick({ q, phase: 'sending', pos });
    const body = {
      category: q.category, description: q.text, reporter_severity: 'high',
      location_name: pos ? `GPS near ${region.label}` : `${region.label}, ${region.region}`,
      location_precision: pos ? 'gps' : 'area_label', location_source: pos ? 'gps' : 'unknown',
      latitude: pos ? Number(pos.lat.toFixed(6)) : null, longitude: pos ? Number(pos.lon.toFixed(6)) : null, location_accuracy_meters: pos?.accuracy ?? null,
      district: region.label, state_or_region: region.region, country_code: region.country, observed_at: new Date().toISOString(),
    };
    enqueue(body, { category: q.category, location_name: body.location_name });
    const { sent } = await flushOutbox();
    const received = sent.find(Boolean);
    setQuick({ q, phase: received ? 'received' : 'queued', pos, report: received });
  }

  async function shareLocation() {
    const pos = await getPosition();
    const text = pos ? `I need help. My location: https://maps.google.com/?q=${pos.lat.toFixed(5)},${pos.lon.toFixed(5)} (±${pos.accuracy} m)` : `I need help near ${region.label}, ${region.region}.`;
    if (navigator.share) { try { await navigator.share({ title: 'My location', text }); return; } catch { /* cancelled */ } }
    window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
  }

  return <div className="sos" role="dialog" aria-modal="true" aria-labelledby="sos-title">
    <div className="sos-head">
      <span className="sos-badge"><span className="sos-pulse" aria-hidden="true" />SOS</span>
      <button type="button" className="sos-close" onClick={onClose} aria-label="Close SOS"><X aria-hidden="true" /></button>
    </div>
    <div className="sos-body">
      <h2 id="sos-title" className="sos-title">Get help now</h2>
      <div className="sos-calls">
        <HoldToCall number="112" label={nepal ? 'India emergency' : 'Police · Fire · Ambulance'} />
        {nepal ? <HoldToCall number="100" label="Nepal Police" /> : <HoldToCall number="1078" label="NDMA disaster helpline" />}
      </div>

      <h3 className="sos-sub">Or send an urgent report with your location</h3>
      {!quick ? <div className="sos-quick">
        {QUICK.map((q) => <button key={q.category} type="button" className="sos-tile" onClick={() => sendQuick(q)}>
          <Scene name={q.scene} className="sos-tile-art" />
          <span className="sos-tile-text"><strong>{q.title}</strong><span>{q.sub}</span></span>
        </button>)}
      </div> : <div className="sos-status" role="status" aria-live="assertive">
        {quick.phase === 'locating' && <><Loader2 className="spin" aria-hidden="true" /><div><strong>Finding your location…</strong><span>Allow location if your phone asks.</span></div></>}
        {quick.phase === 'sending' && <><Loader2 className="spin" aria-hidden="true" /><div><strong>Sending “{quick.q.title}”…</strong><span>{quick.pos ? `GPS fixed (±${quick.pos.accuracy} m)` : 'No GPS — sending your area instead'}</span></div></>}
        {quick.phase === 'received' && <><CheckCircle2 aria-hidden="true" /><div><strong>Received · {quick.report.report_number}</strong><span>Authorities can see it now. Keep calling if anyone is in danger.</span><button type="button" className="sos-link" onClick={() => { onClose(); navigate(`reports/${quick.report.id}`); }}>Track it</button></div></>}
        {quick.phase === 'queued' && <><Clock3 aria-hidden="true" /><div><strong>Saved — no connection</strong><span>It will send by itself when signal returns. Try calling now.</span></div></>}
      </div>}

      <div className="sos-actions">
        <button type="button" className="sos-action" onClick={shareLocation}><Share2 aria-hidden="true" /><span>Share my location</span></button>
        <button type="button" className="sos-action" aria-pressed={alarm} onClick={toggleAlarm}><Megaphone aria-hidden="true" /><span>{alarm ? 'Stop alarm' : 'Loud alarm'}</span></button>
        <button type="button" className="sos-action" onClick={() => { onClose(); navigate('report'); }}><MapPin aria-hidden="true" /><span>Detailed report</span></button>
      </div>
      <p className="sos-note">A report is not a rescue request — calling is the fastest way to get help.</p>
    </div>
  </div>;
}
