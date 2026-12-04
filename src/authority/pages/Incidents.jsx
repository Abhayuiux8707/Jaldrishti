import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { Badge, Callout, Card, Skeleton } from '../../design/ui.jsx';
import { OPERATIONAL, categoryOf, timeAgo } from '../../shared/domain.js';
import { opsReports } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';
import { StateBadge } from './Queue.jsx';
import { VERIFICATION } from '../../shared/domain.js';
import { useNewReportTick } from '../LiveAlerts.jsx';

const COLUMNS = ['new', 'acknowledged', 'monitoring', 'response_initiated', 'resolved'];

export default function Incidents() {
  const tick = useNewReportTick();
  const [rows, setRows] = useState(null);
  useEffect(() => { opsReports().then((r) => setRows(r.data.filter((x) => !['rejected', 'duplicate'].includes(x.verification_state)))).catch(() => setRows([])); }, [tick]);
  return <div className="o-content">
    <div className="stack gap-1"><h2 className="o-title">Incident board</h2><span className="t-sm t-muted">Reports grouped by response status. Open a card to move it — every move needs a reason and is audited.</span></div>
    <Callout tone="neutral">Team assignments are recorded in JALDRISHTI only. No external dispatch or messaging system is connected.</Callout>
    {rows == null ? <Skeleton height={300} /> : <div className="board">
      {COLUMNS.map((col) => { const S = OPERATIONAL[col]; const items = rows.filter((r) => r.operational_state === col);
        return <section key={col} className="board-col" aria-label={S.label}>
          <div className="row between"><span className="row gap-2 t-sm t-strong"><S.icon size={16} aria-hidden="true" />{S.label}</span><Badge tone={S.tone}>{items.length}</Badge></div>
          {items.length === 0 && <span className="t-xs t-muted" style={{ padding: 8 }}>Nothing here.</span>}
          {items.map((r) => { const C = categoryOf(r.category); return <Card key={r.id} as="button" type="button" className="board-card card-link" onClick={() => navigate(`ops/queue/${r.id}`)} style={{ textAlign: 'left' }}>
            <span className="row gap-2 t-sm t-strong"><C.icon size={16} aria-hidden="true" />{C.label}</span>
            <span className="t-xs t-secondary">{r.location_name ?? 'No location'} · {timeAgo(r.created_at)}</span>
            <span className="row-wrap gap-1">{r.source_type === 'demo' && <Badge tone="demo">Demo</Badge>}<StateBadge map={VERIFICATION} value={r.verification_state} />{r.assigned_team && <Badge tone="info" icon={Users}>{r.assigned_team}</Badge>}</span>
          </Card>; })}
        </section>; })}
    </div>}
  </div>;
}
