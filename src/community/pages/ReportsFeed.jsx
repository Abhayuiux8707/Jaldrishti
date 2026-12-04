import React, { useEffect, useState } from 'react';
import { Inbox, RefreshCw } from 'lucide-react';
import { Button, Card, EmptyState, Segmented, Skeleton } from '../../design/ui.jsx';
import { listReports } from '../../shared/api/client.js';
import { CATEGORIES, VERIFICATION } from '../../shared/domain.js';
import { PageHead, ReportCard } from '../components/parts.jsx';

export default function ReportsFeed({ region }) {
  const [scope, setScope] = useState('area');
  const [category, setCategory] = useState('');
  const [verification, setVerification] = useState('');
  const [state, setState] = useState({ status: 'loading', items: [] });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, status: 'loading' }));
    listReports({ area: scope === 'area' ? region.label : undefined, category, verification_status: verification, page_size: 50 })
      .then((r) => live && setState({ status: 'ready', items: r.data, total: r.pagination.total }))
      .catch((e) => live && setState({ status: 'error', items: [], message: e.message }));
    return () => { live = false; };
  }, [scope, category, verification, region.value, tick]);

  return <div className="stack gap-5" style={{ maxWidth: 860 }}>
    <PageHead eyebrow="Community" title="What people are reporting">Reports from residents and travellers. Each shows whether an authority has reviewed it — unreviewed reports are not confirmed.</PageHead>
    <div className="row-wrap gap-3 between">
      <Segmented label="Scope" value={scope} onChange={setScope} options={[{ value: 'area', label: region.label }, { value: 'all', label: 'All areas' }]} />
      <select className="select input-sm" style={{ width: 'auto' }} aria-label="Review status" value={verification} onChange={(e) => setVerification(e.target.value)}>
        <option value="">Any review status</option>{Object.entries(VERIFICATION).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
    </div>
    <div className="chip-row" role="group" aria-label="Filter by type">
      <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory('')}>All types</button>
      {CATEGORIES.map((c) => <button type="button" key={c.value} className="chip" aria-pressed={category === c.value} onClick={() => setCategory(category === c.value ? '' : c.value)}><c.icon aria-hidden="true" />{c.short}</button>)}
    </div>
    <div className="stack gap-3" aria-live="polite" aria-busy={state.status === 'loading'}>
      {state.status === 'ready' && <span className="t-sm t-muted">{state.total} report{state.total === 1 ? '' : 's'}</span>}
      {state.status === 'loading' && [0, 1, 2].map((i) => <Card key={i} pad><Skeleton height={64} /></Card>)}
      {state.status === 'error' && <Card><EmptyState icon={RefreshCw} title="Reports could not be loaded" action={<Button icon={RefreshCw} onClick={() => setTick((t) => t + 1)}>Try again</Button>}>{state.message}</EmptyState></Card>}
      {state.status === 'ready' && (state.items.length ? state.items.map((r) => <ReportCard key={r.id} report={r} />) : <Card><EmptyState icon={Inbox} title="No matching reports">Try a different filter or area.</EmptyState></Card>)}
    </div>
  </div>;
}
