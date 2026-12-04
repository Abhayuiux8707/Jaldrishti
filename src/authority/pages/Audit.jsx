import React, { useEffect, useState } from 'react';
import { Badge, Card, EmptyState, Skeleton } from '../../design/ui.jsx';
import { formatDateTime } from '../../shared/domain.js';
import { opsAudit } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';
import { ACTIONS, auditTarget } from './Overview.jsx';

const ROLE = { reviewer: 'Reviewer', coordinator: 'Coordinator', admin: 'Admin' };
export default function Audit() {
  const [rows, setRows] = useState(null);
  useEffect(() => { opsAudit(300).then((r) => setRows(r.data)).catch(() => setRows([])); }, []);
  return <div className="o-content">
    <div className="stack gap-1"><h2 className="o-title">Audit log</h2><span className="t-sm t-muted">Append-only record of every sign-in and decision. It cannot be edited from the console.</span></div>
    <Card style={{ overflowX: 'auto' }}>{rows == null ? <div style={{ padding: 16 }}><Skeleton height={200} /></div> : rows.length === 0 ? <EmptyState title="No activity yet" /> :
      <table className="table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th><th>Record</th></tr></thead>
        <tbody>{rows.map((a) => <tr key={a.id}><td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(a.created_at)}</td><td><span className="t-strong">{a.actor}</span> <Badge>{ROLE[a.role] ?? a.role}</Badge></td><td>{ACTIONS[a.action] ?? a.action}{auditTarget(a.details ?? {})}</td><td className="t-secondary">{a.details?.reason ?? ''}</td>
          <td>{a.entity_type === 'report' ? <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigate(`ops/queue/${a.entity_id}`)}>Open</button> : <span className="t-muted">—</span>}</td></tr>)}</tbody></table>}</Card>
  </div>;
}
