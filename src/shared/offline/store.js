import { useCallback, useEffect, useRef, useState } from 'react';
import { getHealth, getReport, getReportHistory, submitReport } from '../api/client.js';

/* Offline-first report delivery.
   A report is "received" only after the server answers with a persisted record. Until then it lives in the
   outbox with its idempotency key, so retries can never create a duplicate on the server. */
const OUTBOX = 'jaldrishti.outbox.v1';
const MINE = 'jaldrishti.myReports.v1';
const read = (key) => { try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export function newIdempotencyKey() {
  return crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function enqueue(body, preview) {
  const item = { key: newIdempotencyKey(), body, preview, createdAt: new Date().toISOString(), state: 'queued', attempts: 0 };
  write(OUTBOX, [item, ...read(OUTBOX)]);
  emit();
  return item;
}

export function discard(key) { write(OUTBOX, read(OUTBOX).filter((i) => i.key !== key)); emit(); }

let flushing = false;
export async function flushOutbox() {
  if (flushing) return { sent: [] };
  flushing = true;
  const sent = [];
  try {
    for (const item of read(OUTBOX)) {
      if (item.state === 'failed' && item.permanent) continue;
      update(item.key, { state: 'sending' });
      try {
        const result = await submitReport(item.body, item.key);
        const r = result.data;
        write(OUTBOX, read(OUTBOX).filter((i) => i.key !== item.key));
        remember(r);
        sent.push(r);
      } catch (error) {
        update(item.key, { state: error.offline ? 'queued' : 'failed', permanent: !error.offline && error.status >= 400 && error.status < 500 && error.status !== 429, error: error.message, attempts: (item.attempts ?? 0) + 1 });
        if (error.offline) break; // server unreachable: stop and retry later
      }
    }
  } finally { flushing = false; emit(); }
  return { sent };
}

function update(key, patch) { write(OUTBOX, read(OUTBOX).map((i) => (i.key === key ? { ...i, ...patch } : i))); emit(); }

function remember(r) {
  const entry = { id: r.id, report_number: r.report_number, category: r.category, location_name: r.location_name, created_at: r.created_at, verification_state: r.verification_state, operational_state: r.operational_state, source_type: r.source_type, checked_at: new Date().toISOString() };
  write(MINE, [entry, ...read(MINE).filter((m) => m.id !== r.id)]);
}

export async function refreshMine() {
  const mine = read(MINE);
  const results = await Promise.allSettled(mine.map(async (m) => {
    const [detail, history] = await Promise.all([getReport(m.id), getReportHistory(m.id)]);
    return { ...m, ...pick(detail.data), history: history.data, checked_at: new Date().toISOString() };
  }));
  const next = mine.map((m, i) => (results[i].status === 'fulfilled' ? results[i].value : m));
  // What changed since the phone last checked: the department's decisions coming back to the citizen.
  const changes = [];
  next.forEach((n, i) => {
    const m = mine[i];
    if (m.verification_state && n.verification_state !== m.verification_state) changes.push({ id: n.id, report_number: n.report_number, category: n.category, field: 'verification', from: m.verification_state, to: n.verification_state });
    if (m.operational_state && n.operational_state !== m.operational_state) changes.push({ id: n.id, report_number: n.report_number, category: n.category, field: 'operational', from: m.operational_state, to: n.operational_state });
  });
  if (changes.length) next.forEach((n) => { if (changes.some((c) => c.id === n.id)) n.unseen_update = true; });
  write(MINE, next); emit();
  if (changes.length) window.dispatchEvent(new CustomEvent('jaldrishti:report-update', { detail: changes }));
  return { failed: results.filter((r) => r.status === 'rejected').length, total: mine.length, changes };
}
const pick = (r) => ({ verification_state: r.verification_state, operational_state: r.operational_state, location_name: r.location_name, report_number: r.report_number });

export function useReportsStore() {
  const [, force] = useState(0);
  useEffect(() => { const fn = () => force((n) => n + 1); listeners.add(fn); return () => listeners.delete(fn); }, []);
  return { outbox: read(OUTBOX), mine: read(MINE) };
}

export function markSeen(id) { write(MINE, read(MINE).map((m) => (m.id === id ? { ...m, unseen_update: false } : m))); emit(); }

export function clearLocalReports() { write(OUTBOX, []); write(MINE, []); emit(); }

/** Device network state is not server reachability: both are tracked and reported separately. */
export function useConnectivity() {
  const [state, setState] = useState({ device: navigator.onLine ? 'online' : 'offline', server: 'checking', checkedAt: null });
  const timer = useRef(null);
  const check = useCallback(async () => {
    if (!navigator.onLine) { setState({ device: 'offline', server: 'unreachable', checkedAt: new Date() }); return; }
    try { await getHealth(); setState({ device: 'online', server: 'reachable', checkedAt: new Date() }); flushOutbox(); }
    catch { setState({ device: 'online', server: 'unreachable', checkedAt: new Date() }); }
  }, []);
  useEffect(() => {
    check();
    timer.current = setInterval(check, 30000);
    const on = () => check();
    window.addEventListener('online', on); window.addEventListener('offline', on);
    return () => { clearInterval(timer.current); window.removeEventListener('online', on); window.removeEventListener('offline', on); };
  }, [check]);
  return { ...state, recheck: check };
}
