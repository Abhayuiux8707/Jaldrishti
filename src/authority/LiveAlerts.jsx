import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellOff, BellRing, MapPin, Siren, Volume2, VolumeX, X } from 'lucide-react';
import { opsReports } from '../shared/api/client.js';
import { SEVERITY, categoryOf, timeAgo } from '../shared/domain.js';
import { navigate } from '../shared/router.js';

/* Live intake for the command console.
   Polls the report list every few seconds. Reports already on the server when the console opens are
   "seen"; anything newer raises an alert. Urgent = SOS quick report, people at risk, or reporter said "high".
   The alert never decides anything: it only makes sure a person looks at the report quickly. */

const POLL_MS = 8000;
const SOUND_KEY = 'jaldrishti.ops.sound';
const TITLE = document.title;
export const freshIds = new Set(); // reports that arrived while this console was open (Queue shows "New")

export const isUrgent = (r) => r.category === 'people-at-risk' || r.reporter_severity === 'high' || /^SOS\b/i.test(r.description ?? '');

let audio;
function chime(urgent) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const notes = urgent ? [880, 660, 880, 660] : [660, 880];
    notes.forEach((f, i) => {
      const o = audio.createOscillator(); const g = audio.createGain();
      const t = audio.currentTime + i * 0.18;
      o.type = urgent ? 'square' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(urgent ? 0.12 : 0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.17);
    });
  } catch { /* audio unavailable */ }
}

export function useLiveFeed({ enabled, onNew }) {
  const seen = useRef(null);
  const [incoming, setIncoming] = useState([]); // newest first
  const [unread, setUnread] = useState(0);
  const [status, setStatus] = useState({ state: 'connecting', at: null });
  const [sound, setSound] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const soundRef = useRef(sound); soundRef.current = sound;
  const onNewRef = useRef(onNew); onNewRef.current = onNew;

  const poll = useCallback(async () => {
    try {
      const { data } = await opsReports({ page_size: 40 });
      if (!seen.current) { seen.current = new Set(data.map((r) => r.id)); setStatus({ state: 'live', at: new Date() }); return; }
      const fresh = data.filter((r) => !seen.current.has(r.id));
      fresh.forEach((r) => { seen.current.add(r.id); freshIds.add(r.id); });
      setStatus({ state: 'live', at: new Date() });
      if (!fresh.length) return;
      const items = fresh.map((r) => ({ ...r, urgent: isUrgent(r), arrivedAt: new Date() }));
      setIncoming((all) => [...items, ...all].slice(0, 30));
      setUnread((n) => n + items.length);
      const urgent = items.some((i) => i.urgent);
      if (soundRef.current) chime(urgent);
      if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
        items.slice(0, 3).forEach((r) => { try { const n = new Notification(`${r.urgent ? 'URGENT · ' : ''}New report: ${categoryOf(r.category).label}`, { body: `${r.report_number} · ${r.location_name ?? 'Location not named'}`, tag: r.id, icon: '/favicon-ops.svg' }); n.onclick = () => { window.focus(); navigate(`ops/queue/${r.id}`); }; } catch { /* */ } });
      }
      window.dispatchEvent(new CustomEvent('jaldrishti:ops-new', { detail: items }));
      onNewRef.current?.(items);
    } catch { setStatus((s) => ({ ...s, state: 'offline' })); }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    poll();
    const t = setInterval(poll, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') poll(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [enabled, poll]);

  // Flash the tab title while alerts are unread, so the console is noticed from another tab.
  useEffect(() => {
    if (!unread) { document.title = TITLE; return undefined; }
    let on = true;
    const t = setInterval(() => { document.title = on ? `(${unread}) New report · JALDRISHTI` : TITLE; on = !on; }, 1200);
    return () => { clearInterval(t); document.title = TITLE; };
  }, [unread]);

  const toggleSound = () => { const v = !sound; setSound(v); localStorage.setItem(SOUND_KEY, v ? 'on' : 'off'); if (v) chime(false); };
  return { incoming, unread, markRead: () => setUnread(0), status, sound, toggleSound, dismiss: (id) => { setIncoming((all) => all.map((r) => (r.id === id ? { ...r, dismissed: true } : r))); setUnread((n) => Math.max(0, n - 1)); } };
}

/** Top-bar bell with the intake list. */
export function AlertBell({ feed }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const Icon = feed.unread ? BellRing : Bell;
  return <div className="alert-bell" ref={ref}>
    <button type="button" className="icon-btn" aria-label={feed.unread ? `${feed.unread} new reports` : 'Incoming reports'} aria-expanded={open} data-ringing={feed.unread > 0} onClick={() => { setOpen((o) => !o); feed.markRead(); }}>
      <Icon aria-hidden="true" />{feed.unread > 0 && <span className="bell-count">{feed.unread > 9 ? '9+' : feed.unread}</span>}
    </button>
    {open && <div className="alert-pop" role="dialog" aria-label="Incoming reports">
      <div className="alert-pop-head">
        <span className="stack"><span className="t-strong">Incoming reports</span><span className="t-xs t-muted">{feed.status.state === 'live' ? `Live · checked ${feed.status.at ? timeAgo(feed.status.at.toISOString()) : ''}` : feed.status.state === 'offline' ? 'Server unreachable · retrying' : 'Connecting…'}</span></span>
        <button type="button" className="icon-btn sm" aria-label={feed.sound ? 'Mute alert sound' : 'Turn alert sound on'} onClick={feed.toggleSound}>{feed.sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>
      </div>
      {perm === 'default' && <button type="button" className="alert-perm" onClick={() => Notification.requestPermission().then(setPerm)}><Bell aria-hidden="true" />Also alert me when this tab is in the background</button>}
      {perm === 'denied' && <p className="alert-perm muted"><BellOff aria-hidden="true" />Desktop alerts are blocked in this browser's site settings.</p>}
      <div className="alert-list">
        {feed.incoming.length === 0 ? <p className="t-sm t-muted" style={{ padding: 'var(--s-5)', textAlign: 'center' }}>Nothing new since you opened the console. New reports appear here within seconds.</p>
          : feed.incoming.map((r) => <IntakeRow key={r.id} r={r} onOpen={() => { setOpen(false); navigate(`ops/queue/${r.id}`); }} />)}
      </div>
    </div>}
  </div>;
}

function IntakeRow({ r, onOpen }) {
  const C = categoryOf(r.category);
  return <button type="button" className="intake-row" data-urgent={r.urgent} onClick={onOpen}>
    <span className="intake-icon"><C.icon aria-hidden="true" /></span>
    <span className="stack grow" style={{ minWidth: 0 }}>
      <span className="row between gap-2"><span className="t-strong truncate">{r.urgent && <span className="urgent-tag">Urgent</span>}{C.label}</span><span className="t-xs t-muted" style={{ flex: 'none' }}>{timeAgo(r.created_at)}</span></span>
      <span className="t-xs t-secondary truncate">{r.report_number} · {r.location_name ?? 'Location not named'}</span>
    </span>
  </button>;
}

/** Slide-in cards for reports that just arrived. Urgent ones stay until someone acts. */
export function AlertStack({ feed }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const live = feed.incoming.filter((r) => !r.dismissed && (r.urgent || now - r.arrivedAt.getTime() < 15000)).slice(0, 3);
  if (!live.length) return null;
  return <div className="alert-stack" role="region" aria-label="New report alerts" aria-live="assertive">
    {live.map((r) => { const C = categoryOf(r.category); const sev = SEVERITY.find((s) => s.value === r.reporter_severity);
      return <div key={r.id} className="alert-card" data-urgent={r.urgent}>
        <div className="alert-card-band">{r.urgent ? <><Siren aria-hidden="true" />Urgent · new report</> : <><Bell aria-hidden="true" />New report</>}<span className="grow" /><span className="t-num">{r.report_number}</span></div>
        <div className="alert-card-body">
          <span className="intake-icon lg"><C.icon aria-hidden="true" /></span>
          <span className="stack gap-1 grow" style={{ minWidth: 0 }}>
            <span className="t-strong">{C.label}{sev && sev.value !== 'unknown' ? ` · ${sev.label}` : ''}</span>
            <span className="t-sm t-secondary row gap-1"><MapPin size={14} aria-hidden="true" /><span className="truncate">{r.location_name ?? 'Location not named'}</span></span>
            {r.description && <span className="t-sm clamp-2">“{r.description}”</span>}
          </span>
        </div>
        <div className="alert-card-foot">
          <span className="t-xs t-muted">{r.source_type === 'demo' ? 'Demo · ' : ''}Not yet reviewed · {timeAgo(r.created_at)}</span>
          <span className="row gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => feed.dismiss(r.id)}>Later</button>
            <button type="button" className={`btn btn-sm ${r.urgent ? 'btn-danger' : 'btn-primary'}`} onClick={() => { feed.dismiss(r.id); navigate(`ops/queue/${r.id}`); }}>Review now</button>
          </span>
        </div>
        <button type="button" className="alert-x" aria-label="Dismiss alert" onClick={() => feed.dismiss(r.id)}><X aria-hidden="true" /></button>
      </div>; })}
  </div>;
}

/** Changes whenever new reports arrive, so pages can reload their data. */
export function useNewReportTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const on = () => setTick((t) => t + 1); window.addEventListener('jaldrishti:ops-new', on); return () => window.removeEventListener('jaldrishti:ops-new', on); }, []);
  return tick;
}
