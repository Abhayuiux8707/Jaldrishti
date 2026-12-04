import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileQuestion, MapPin, RefreshCw } from 'lucide-react';
import { Badge, Button, Callout, Card, EmptyState, Skeleton } from '../../design/ui.jsx';
import { getReport, getReportHistory } from '../../shared/api/client.js';
import { OPERATIONAL, VERIFICATION, categoryOf, formatDateTime, timeAgo } from '../../shared/domain.js';
import { markSeen, useReportsStore } from '../../shared/offline/store.js';
import { PageHead, StateBadges } from '../components/parts.jsx';

export default function ReportDetail({ id }) {
  const { mine } = useReportsStore();
  const [state, setState] = useState({ status: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, status: s.report ? 'refreshing' : 'loading' }));
    Promise.all([getReport(id), getReportHistory(id)])
      .then(([r, h]) => live && setState({ status: 'ready', report: r.data, history: h.data, checked: new Date() }))
      .catch((e) => live && setState((s) => ({ ...s, status: e.status === 404 ? 'missing' : 'error', message: e.message })));
    return () => { live = false; };
  }, [id, tick]);
  const isMineId = mine.some((m) => m.id === id);
  useEffect(() => {
    if (!isMineId) return undefined;
    markSeen(id);
    const on = (e) => { if (e.detail.some((c) => c.id === id)) { setTick((t) => t + 1); markSeen(id); } };
    window.addEventListener('jaldrishti:report-update', on);
    return () => window.removeEventListener('jaldrishti:report-update', on);
  }, [id, isMineId]);

  if (state.status === 'loading') return <div className="stack gap-4"><Skeleton height={36} width="50%" /><Skeleton height={140} /><Skeleton height={220} /></div>;
  if (state.status === 'missing') return <Card><EmptyState icon={FileQuestion} title="Report not found">It may have been removed. Check the reference number and try again.</EmptyState></Card>;
  if (!state.report) return <Card><EmptyState icon={RefreshCw} title="Could not load this report" action={<Button onClick={() => setTick((t) => t + 1)} icon={RefreshCw}>Try again</Button>}>{state.message}</EmptyState></Card>;

  const r = state.report;
  const c = categoryOf(r.category);
  const v = VERIFICATION[r.verification_state] ?? VERIFICATION.unverified;
  const o = OPERATIONAL[r.operational_state] ?? OPERATIONAL.new;
  const isMine = mine.some((m) => m.id === r.id);

  return <div className="stack gap-5" style={{ maxWidth: 820 }}>
    <PageHead back={() => history.back()} eyebrow={isMine ? 'Your report' : 'Community report'} title={c.label}
      action={<Button size="sm" variant="ghost" icon={RefreshCw} loading={state.status === 'refreshing'} onClick={() => setTick((t) => t + 1)}>Refresh</Button>}>
      <span className="row-wrap gap-2"><span className="t-mono t-strong">{r.report_number}</span><span className="t-muted">· sent {timeAgo(r.created_at)}</span></span>
    </PageHead>
    {state.status === 'error' && <Callout tone="warning">Could not refresh — showing the status from {formatDateTime(state.checked)}.</Callout>}
    {r.source_type === 'demo' && <Callout tone="demo" title="Demonstration data">This report was created for a demo. It does not describe a real event.</Callout>}

    <section aria-label="Status" className="tracker">
      <div className="tracker-step tone-success"><span className="t-eyebrow">1 · Delivery</span><span className="tracker-value"><CheckCircle2 aria-hidden="true" />Received</span><span className="t-xs t-muted">Stored by the server</span></div>
      <div className={`tracker-step tone-${v.tone}`}><span className="t-eyebrow">2 · Review</span><span className="tracker-value"><v.icon aria-hidden="true" />{v.label}</span><span className="t-xs t-muted">{v.help}</span></div>
      <div className={`tracker-step tone-${o.tone}`}><span className="t-eyebrow">3 · Response</span><span className="tracker-value"><o.icon aria-hidden="true" />{o.label}</span><span className="t-xs t-muted">{o.help}</span></div>
    </section>

    <Card>
      <div className="card-body stack gap-4">
        <StateBadges report={r} />
        {r.description && <p>{r.description}</p>}
        <dl className="kv">
          <dt>Location</dt><dd className="row gap-1"><MapPin size={14} aria-hidden="true" />{r.location_name || 'Not shared'}</dd>
          <dt>Area</dt><dd>{[r.district, r.state_or_region].filter(Boolean).join(', ') || '—'}</dd>
          <dt>Seen</dt><dd>{r.observed_at ? formatDateTime(r.observed_at) : 'Not given'}</dd>
          <dt>Reporter’s impression</dt><dd>{{ low: 'Minor', moderate: 'Serious', high: 'Dangerous', unknown: 'Not sure' }[r.reporter_severity] ?? 'Not given'}</dd>
        </dl>
        <p className="t-xs t-muted">Exact coordinates and reporter details are visible only to authority reviewers.</p>
      </div>
    </Card>

    <Card>
      <div className="card-header"><h2 className="card-title">History</h2><Badge>{state.history.length} events</Badge></div>
      <div className="card-body">
        <ol className="timeline">{state.history.map((h) => {
          const meta = h.dimension === 'verification' ? VERIFICATION[h.new_status] : h.dimension === 'operational' ? OPERATIONAL[h.new_status] : { label: 'Received by server', tone: 'success', icon: CheckCircle2 };
          const Icon = meta?.icon ?? CheckCircle2;
          return <li key={h.id}><span className={`timeline-dot tone-${meta?.tone ?? 'neutral'}`}><Icon aria-hidden="true" /></span>
            <div className="stack gap-1"><span className="t-strong t-sm">{h.dimension === 'operational' ? `Response: ${meta?.label}` : h.dimension === 'verification' ? `Review: ${meta?.label}` : meta.label}</span>
              <span className="t-xs t-muted">{formatDateTime(h.created_at)} · by {h.changed_by === 'system' ? 'system' : 'an authority reviewer'}</span></div></li>;
        })}</ol>
      </div>
    </Card>
  </div>;
}
