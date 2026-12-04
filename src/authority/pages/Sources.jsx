import React, { useCallback, useEffect, useState } from 'react';
import { CloudDownload, Gauge, Siren } from 'lucide-react';
import { Badge, Button, Callout, Card, CardHeader, Skeleton, useToast } from '../../design/ui.jsx';
import { REGIONS, formatDateTime, timeAgo } from '../../shared/domain.js';
import { ApiError, getSources, opsIngest, opsSourceRuns } from '../../shared/api/client.js';
import { FRESH } from './Overview.jsx';

export default function Sources() {
  const toast = useToast();
  const [sources, setSources] = useState(null);
  const [runs, setRuns] = useState({});
  const [busy, setBusy] = useState('');
  const load = useCallback(() => getSources().then(async (r) => { setSources(r.data); const all = {}; for (const s of r.data) { try { all[s.id] = (await opsSourceRuns(s.id)).data; } catch { all[s.id] = []; } } setRuns(all); }).catch(() => setSources([])), []);
  useEffect(() => { load(); }, [load]);
  async function ingest(source, region) {
    setBusy(`${source.id}:${region.value}`);
    try { const r = await opsIngest(source.id, region.center[0], region.center[1]); toast(`${region.label}: ${r.data?.records_inserted ?? 0} new, ${r.data?.records_updated ?? 0} updated values from ${source.provider}.`, 'success'); load(); }
    catch (e) { toast(e instanceof ApiError ? e.message : 'Ingestion failed — the provider or server could not be reached.', 'critical'); load(); }
    finally { setBusy(''); }
  }
  return <div className="o-content">
    <div className="stack gap-1"><h2 className="o-title">Data sources</h2><span className="t-sm t-muted">Every value shown in JALDRISHTI comes from one of these, with its fetch time.</span></div>
    {sources == null ? <Skeleton height={240} /> : sources.map((s) => { const f = FRESH[s.freshness_threshold_state] ?? FRESH.unknown; const list = runs[s.id] ?? [];
      return <Card key={s.id}><CardHeader title={s.name} subtitle={`${s.provider} · ${s.attribution ?? ''}`} action={<Badge tone={f.tone} dot>{f.label}</Badge>} />
        <div className="card-body stack gap-5">
          <dl className="kv"><dt>Last success</dt><dd>{s.last_success_at ? `${formatDateTime(s.last_success_at)} (${timeAgo(s.last_success_at)})` : 'Never'}</dd><dt>Expected every</dt><dd>{s.update_frequency_minutes ? `${s.update_frequency_minutes} min` : '—'}</dd><dt>Licence</dt><dd>{s.licence_reference ?? '—'}</dd>{s.last_failure_reason && <><dt>Last failure</dt><dd>{s.last_failure_reason}</dd></>}</dl>
          {s.slug === 'open-meteo-forecast' && <div className="stack gap-2"><span className="t-eyebrow">Fetch now</span><div className="row-wrap gap-2">{REGIONS.map((r) => <Button key={r.value} size="sm" icon={CloudDownload} loading={busy === `${s.id}:${r.value}`} disabled={Boolean(busy)} onClick={() => ingest(s, r)}>{r.label}</Button>)}</div></div>}
          <div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Started</th><th>Status</th><th>Fetched</th><th>Inserted</th><th>Updated</th><th>Rejected</th></tr></thead>
            <tbody>{list.length ? list.slice(0, 8).map((r) => <tr key={r.id}><td>{formatDateTime(r.started_at)}</td><td><Badge tone={r.status === 'successful' ? 'success' : r.status === 'failed' ? 'critical' : 'neutral'}>{r.status}</Badge></td><td className="t-num">{r.records_fetched}</td><td className="t-num">{r.records_inserted}</td><td className="t-num">{r.records_updated}</td><td className="t-num">{r.records_rejected}</td></tr>) : <tr><td colSpan={6} className="t-muted">No runs yet.</td></tr>}</tbody></table></div>
        </div></Card>; })}
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px,100%),1fr))' }}>
      {[[Gauge, 'River gauges', 'Central Water Commission (India) and DHM Nepal river levels'], [Siren, 'Official warnings', 'IMD, NDMA and DHM Nepal alert feeds']].map(([I, t, s]) => <Card key={t} pad><div className="row gap-3"><span className="avatar-icon tone-neutral"><I aria-hidden="true" /></span><div className="stack grow"><span className="t-strong">{t}</span><span className="t-xs t-muted">{s}</span></div><Badge>Not connected</Badge></div></Card>)}
    </div>
    <Callout tone="neutral">Feeds that are not connected are never simulated. The public app says so instead of implying that an area is safe.</Callout>
  </div>;
}
