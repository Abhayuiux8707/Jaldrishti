import React, { useEffect, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { OPERATIONAL, VERIFICATION, categoryOf } from '../../shared/domain.js';
import { flushOutbox, refreshMine, useReportsStore } from '../../shared/offline/store.js';
import { navigate } from '../../shared/router.js';

/* Closes the loop: the department's decisions come back to the person who reported.
   The phone checks its own reports every 20 s while the app is open and the server is reachable.
   Wording is plain and calm, and only ever describes what a person at the authority actually did. */

const SAY = {
  verification: {
    under_review: { title: 'An official is looking at your report', body: 'A reviewer at the district control room has opened it.' },
    verified: { title: 'Your report was verified', body: 'An official confirmed it. Thank you — it helps warn others nearby.' },
    needs_more_information: { title: 'The reviewer needs a little more detail', body: 'Open the report to see what would help.' },
    rejected: { title: 'Your report could not be confirmed', body: 'If it is still happening, please report again with a photo or location.' },
    duplicate: { title: 'Linked to an earlier report', body: 'Someone reported the same event. Your report was added to it.' },
  },
  operational: {
    acknowledged: { title: 'The authority has acknowledged it', body: 'Your report is on the response desk.' },
    monitoring: { title: 'Officials are monitoring the situation', body: 'They are watching it. Stay alert and follow local advice.' },
    response_initiated: { title: 'Response under way', body: 'Officials have started a response. Keep yourself safe and follow their instructions.' },
    resolved: { title: 'Marked resolved', body: 'Authorities marked this as dealt with.' },
    closed: { title: 'Closed', body: 'No further action is planned on this report.' },
  },
};
const POLL_MS = 20000;

export function useStatusSync(connectivity) {
  const { mine, outbox } = useReportsStore();
  const active = connectivity.device !== 'offline' && (mine.length > 0 || outbox.length > 0);
  useEffect(() => {
    if (!active) return undefined;
    const run = async () => { if (document.visibilityState !== 'visible') return; await flushOutbox(); await refreshMine(); };
    const t = setInterval(run, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') run(); };
    document.addEventListener('visibilitychange', vis);
    run();
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [active]);
}

export function StatusUpdateBanner() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      const next = e.detail.map((c) => ({ ...c, key: `${c.id}-${c.field}-${c.to}` }));
      setItems((all) => [...next, ...all.filter((a) => !next.some((n) => n.key === a.key))].slice(0, 3));
      try { navigator.vibrate?.([60, 40, 60]); } catch { /* */ }
    };
    window.addEventListener('jaldrishti:report-update', on);
    return () => window.removeEventListener('jaldrishti:report-update', on);
  }, []);
  useEffect(() => {
    if (!items.length) return undefined;
    const t = setTimeout(() => setItems((all) => all.slice(0, -1)), 9000);
    return () => clearTimeout(t);
  }, [items]);
  if (!items.length) return null;
  return <div className="update-stack" role="status" aria-live="polite">
    {items.map((c) => {
      const map = c.field === 'verification' ? VERIFICATION : OPERATIONAL;
      const meta = map[c.to] ?? {}; const Icon = meta.icon ?? ChevronRight;
      const say = SAY[c.field]?.[c.to] ?? { title: `Status: ${meta.label ?? c.to}`, body: '' };
      return <div key={c.key} className={`update-card tone-${meta.tone ?? 'info'}`}>
        <button type="button" className="update-main" onClick={() => { setItems((all) => all.filter((a) => a.key !== c.key)); navigate(`reports/${c.id}`); }}>
          <span className="update-icon"><Icon aria-hidden="true" /></span>
          <span className="stack gap-1 grow" style={{ minWidth: 0 }}>
            <span className="t-xs update-eyebrow">Update · {categoryOf(c.category).label} · {c.report_number}</span>
            <span className="t-strong">{say.title}</span>
            {say.body && <span className="t-sm t-secondary">{say.body}</span>}
          </span>
          <ChevronRight size={18} aria-hidden="true" className="t-muted" />
        </button>
        <button type="button" className="update-x" aria-label="Dismiss update" onClick={() => setItems((all) => all.filter((a) => a.key !== c.key))}><X aria-hidden="true" /></button>
      </div>;
    })}
  </div>;
}

/** Home: the person's most recent open report, with where it is in the loop. */
export function ActiveReportCard() {
  const { mine } = useReportsStore();
  const r = mine.find((m) => !['resolved', 'closed'].includes(m.operational_state) && Date.now() - new Date(m.created_at).getTime() < 3 * 864e5);
  if (!r) return null;
  const C = categoryOf(r.category);
  const reviewed = r.verification_state && r.verification_state !== 'unverified';
  const acting = ['acknowledged', 'monitoring', 'response_initiated'].includes(r.operational_state);
  const v = VERIFICATION[r.verification_state] ?? VERIFICATION.unverified;
  const o = OPERATIONAL[r.operational_state] ?? OPERATIONAL.new;
  const steps = [{ label: 'Sent', done: true }, { label: 'Reviewed', done: reviewed, now: !reviewed }, { label: 'Response', done: acting, now: reviewed && !acting }];
  const headline = acting ? o.label : reviewed ? v.label : r.verification_state === 'under_review' ? 'An official is looking at it' : 'Waiting for an official to review';
  return <button type="button" className="active-report" onClick={() => navigate(`reports/${r.id}`)}>
    <span className="row between gap-2" style={{ width: '100%' }}>
      <span className="t-xs t-strong active-report-eyebrow"><span className="live-dot" aria-hidden="true" />Your report · {C.label}</span>
      {r.unseen_update && <span className="new-update">Updated</span>}
    </span>
    <span className="row between gap-3" style={{ width: '100%' }}><span className="t-strong" style={{ fontSize: '1.05rem' }}>{headline}</span><ChevronRight size={18} aria-hidden="true" className="t-muted" /></span>
    <span className="active-steps" aria-label="Progress">{steps.map((s, i) => <span key={i} data-done={s.done} data-now={s.now || undefined}><i />{s.label}</span>)}</span>
  </button>;
}
