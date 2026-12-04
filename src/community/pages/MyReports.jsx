import React, { useEffect, useState } from 'react';
import { ChevronRight, Clock3, Inbox, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { Badge, Button, Callout, Card, EmptyState } from '../../design/ui.jsx';
import { DELIVERY, OPERATIONAL, VERIFICATION, categoryOf, formatTime, timeAgo } from '../../shared/domain.js';
import { discard, flushOutbox, refreshMine, useReportsStore } from '../../shared/offline/store.js';
import { navigate } from '../../shared/router.js';
import { PageHead } from '../components/parts.jsx';

export default function MyReports({ connectivity }) {
  const { outbox, mine } = useReportsStore();
  const [sync, setSync] = useState({ state: 'idle' });
  async function refresh() {
    setSync({ state: 'checking' });
    await flushOutbox();
    const { failed, total } = await refreshMine();
    setSync({ state: failed ? 'partial' : 'ok', failed, total, at: new Date() });
  }
  useEffect(() => { if (mine.length || outbox.length) refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="stack gap-5" style={{ maxWidth: 860 }}>
    <PageHead eyebrow="Your activity" title="My reports" action={<Button size="sm" icon={RefreshCw} loading={sync.state === 'checking'} onClick={refresh}>Check status</Button>}>
      Reports sent from this device. There is no account, so other devices won’t show them.
    </PageHead>
    {sync.state === 'ok' && <span className="t-sm t-muted">Status checked with the server at {formatTime(sync.at)}.</span>}
    {sync.state === 'partial' && <Callout tone="warning">Could not reach the server for {sync.failed} of {sync.total} reports. Their status may be out of date.</Callout>}

    {outbox.length > 0 && <section className="stack gap-3" aria-labelledby="outbox-title">
      <div className="row gap-2"><h2 id="outbox-title" className="t-h4">Not sent yet</h2><Badge tone="advisory">{outbox.length}</Badge></div>
      <Callout tone="advisory" icon={Clock3}>{connectivity.server === 'reachable' ? 'Sending now…' : 'These are saved on this device and will send automatically when the server can be reached.'}</Callout>
      {outbox.map((item) => { const d = DELIVERY[item.state] ?? DELIVERY.queued; const c = categoryOf(item.preview?.category); return <Card key={item.key}><div className="row gap-3" style={{ padding: 'var(--s-4)' }}>
        <span className={`avatar-icon tone-${d.tone}`}><c.icon aria-hidden="true" /></span>
        <div className="stack gap-1 grow"><span className="t-strong">{c.label}</span><span className="t-xs t-muted">Saved {timeAgo(item.createdAt)}{item.error ? ` · ${item.error}` : ''}</span><Badge tone={d.tone} icon={d.icon}>{d.label}</Badge></div>
        <Button size="sm" icon={Send} onClick={() => flushOutbox()}>Retry</Button>
        <Button size="sm" variant="ghost" icon={Trash2} aria-label="Discard this unsent report" onClick={() => { if (window.confirm('Discard this unsent report? It has not reached the server.')) discard(item.key); }} />
      </div></Card>; })}
    </section>}

    <section className="stack gap-3" aria-labelledby="sent-title">
      <h2 id="sent-title" className="t-h4">Received by the server</h2>
      {mine.length ? <Card><div className="list">{mine.map((m) => { const c = categoryOf(m.category); const v = VERIFICATION[m.verification_state] ?? VERIFICATION.unverified; const o = OPERATIONAL[m.operational_state] ?? OPERATIONAL.new; return <button type="button" key={m.id} className="list-item" onClick={() => navigate(`reports/${m.id}`)} style={{ padding: 'var(--s-4)' }}>
        <span className={`avatar-icon tone-${v.tone}`}><c.icon aria-hidden="true" /></span>
        <div className="stack gap-2 grow"><div className="row gap-2"><span className="t-strong">{c.label}</span><span className="t-mono t-xs t-muted">{m.report_number}</span></div>
          <div className="row-wrap gap-2"><Badge tone={v.tone} icon={v.icon}>{v.label}</Badge>{m.operational_state !== 'new' && <Badge tone={o.tone} icon={o.icon}>{o.label}</Badge>}</div>
          <span className="t-xs t-muted">Sent {timeAgo(m.created_at)}</span></div>
        <ChevronRight size={18} className="t-muted" aria-hidden="true" />
      </button>; })}</div></Card>
        : <Card><EmptyState icon={Inbox} title="No reports yet" action={<Button variant="primary" icon={Plus} onClick={() => navigate('report')}>Report what you see</Button>}>When you report flooding, landslides or blocked roads, you can follow their review here.</EmptyState></Card>}
    </section>
  </div>;
}
