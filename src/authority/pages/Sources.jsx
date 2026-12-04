import React, { useCallback, useEffect, useState } from 'react';
import { CloudDownload, FlaskConical, Gauge, Siren, Trash2 } from 'lucide-react';
import { Badge, Button, Callout, Card, CardHeader, Skeleton, useToast } from '../../design/ui.jsx';
import { REGIONS, formatDateTime, timeAgo } from '../../shared/domain.js';
import { ApiError, getSources, opsDemoClear, opsDemoSeed, opsDemoStatus, opsIngest, opsSourceRuns } from '../../shared/api/client.js';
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
    <DemoData />
    <Callout tone="neutral">Feeds that are not connected are never simulated. The public app says so instead of implying that an area is safe.</Callout>
  </div>;
}

/** Presenter controls. Demo records are labelled everywhere and removed completely by "Clear". */
function DemoData() {
  const toast = useToast();
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState('');
  const load = useCallback(() => opsDemoStatus().then((r) => setSt(r.data)).catch(() => setSt({ loaded: false, allowed: false })), []);
  useEffect(() => { load(); }, [load]);
  async function run(kind) {
    if (kind === 'clear' && !window.confirm('Remove all demo reports and demo alerts? Real reports are not touched.')) return;
    setBusy(kind);
    try { const r = await (kind === 'seed' ? opsDemoSeed() : opsDemoClear()); toast(kind === 'seed' ? `Loaded ${r.data.reports} demo reports and ${r.data.alerts} past alerts.` : `Removed ${r.data.reports} demo reports and ${r.data.alerts} demo alerts.`, 'success'); load(); }
    catch (e) { toast(e instanceof ApiError ? e.message : 'The server could not be reached.', 'critical'); }
    finally { setBusy(''); }
  }
  if (!st) return null;
  return <Card><CardHeader title="Demo data (for presentations and training)" subtitle="Two weeks of example activity across all three districts. Every item is labelled Demo in both apps." action={<Badge tone={st.loaded ? 'demo' : 'neutral'}>{st.loaded ? 'Loaded' : 'Not loaded'}</Badge>} />
    <div className="card-body stack gap-4">
      <p className="t-sm t-secondary">About 40 reports with reviews, notes, team assignments and past alerts, so the console and the public app look like they have been in use. Places are real towns; events and people are invented.</p>
      {st.allowed ? <div className="row-wrap gap-2">
        <Button variant="primary" icon={FlaskConical} loading={busy === 'seed'} disabled={st.loaded || Boolean(busy)} onClick={() => run('seed')}>Load demo data</Button>
        <Button icon={Trash2} loading={busy === 'clear'} disabled={!st.loaded || Boolean(busy)} onClick={() => run('clear')}>Clear demo data</Button>
      </div> : <Callout tone="neutral">Demo data is turned off on this server.</Callout>}
    </div></Card>;
}
