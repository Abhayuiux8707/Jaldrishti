import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, Database, FileText, Siren } from 'lucide-react';
import { Badge, Button, Callout, Card, CardHeader, EmptyState, Skeleton, Stat } from '../../design/ui.jsx';
import { BarChart, HBars, StackedBar } from '../../design/charts.jsx';
import { CATEGORIES, OPERATIONAL, REGIONS, VERIFICATION, categoryOf, timeAgo } from '../../shared/domain.js';
import { opsAudit, opsOverview, opsReports } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';
import MapView from '../../shared/map/MapView.jsx';
import { useNewReportTick } from '../LiveAlerts.jsx';
import { DistrictWeatherRow, useWeatherConfigured } from '../../shared/weather/live.jsx';

export const FRESH = { fresh: { label: 'Fresh', tone: 'success' }, delayed: { label: 'Delayed', tone: 'advisory' }, stale: { label: 'Stale', tone: 'warning' }, unknown: { label: 'Unknown', tone: 'neutral' } };
export const ACTIONS = { 'auth.signed_in': 'Signed in', 'report.verification_recorded': 'Review decision', 'report.operational_status_changed': 'Status change', 'report.edited': 'Report edited', 'incident.assigned': 'Team assigned', 'incident.note_added': 'Note added', 'alert.issued': 'Alert sent', 'alert.ended': 'Alert ended', 'demo.loaded': 'Demo data loaded', 'demo.cleared': 'Demo data cleared' };
export const auditTarget = (d = {}) => { const to = d.result ?? d.new; return to ? ` → ${VERIFICATION[to]?.label ?? OPERATIONAL[to]?.label ?? to}` : d.team ? ` → ${d.team}` : d.title ? ` · ${d.title}${d.district ? ` (${d.district})` : ''}` : d.reports != null ? ` · ${d.reports} reports` : ''; };
export function reportMarkers(rows, selectedId) {
  return rows.filter((r) => r.latitude != null).map((r) => ({ id: r.id, lat: r.latitude, lon: r.longitude, Icon: categoryOf(r.category).icon, tone: (VERIFICATION[r.verification_state] ?? {}).tone, selected: r.id === selectedId, demo: r.source_type === 'demo', label: `${r.report_number} · ${categoryOf(r.category).label}` }));
}

export default function Overview({ ctx }) {
  const tick = useNewReportTick();
  const wxOk = useWeatherConfigured();
  const [data, setData] = useState(null);
  const [reports, setReports] = useState([]);
  const [audit, setAudit] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    opsOverview().then((r) => setData(r.data)).catch(() => setError('Could not load the overview from the server.'));
    opsReports().then((r) => setReports(r.data)).catch(() => {});
    opsAudit(8).then((r) => setAudit(r.data)).catch(() => {});
  }, [tick]);
  if (error) return <div className="o-content"><Callout tone="critical">{error}</Callout></div>;
  if (!data) return <div className="o-content"><div className="kpi-grid">{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={110} />)}</div><Skeleton height={260} /></div>;

  const daily = data.daily.map((d) => ({ value: d.count, label: d.date.slice(8), tip: new Date(`${d.date}T00:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short' }) }));
  const ver = Object.entries(VERIFICATION).map(([k, v]) => ({ label: v.label, tone: v.tone === 'neutral' && k !== 'unverified' ? 'neutral' : v.tone, value: data.by_verification[k] ?? 0 }));
  const cats = CATEGORIES.map((c) => ({ label: c.label, icon: c.icon, value: data.by_category[c.value] ?? 0 })).filter((r) => r.value).sort((a, b) => b.value - a.value);

  return <div className="o-content">
    <div className="row between wrap gap-3">
      <div className="stack gap-1"><h2 className="o-title">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {ctx.user.display_name?.split(' ')[0]}</h2><span className="t-sm t-muted">Updated {timeAgo(data.generated_at)} · all figures come straight from submitted reports</span></div>
      <Button variant="primary" iconRight={ArrowRight} onClick={() => navigate('ops/queue')}>Open review queue</Button>
    </div>
    <div className="kpi-grid">
      <Stat label="Awaiting review" icon={ClipboardList} value={data.awaiting_review} tone={data.awaiting_review ? 'warning' : undefined} foot="Unverified, under review or needing info" />
      <Stat label="Open incidents" icon={Siren} value={data.open_incidents} foot="Not resolved or closed" />
      <Stat label="Human-verified" icon={CheckCircle2} value={data.verified} foot="Confirmed by a reviewer" />
      <Stat label="Total reports" icon={FileText} value={data.total_reports} foot={data.demo_reports ? `${data.demo_reports} are demo data` : 'All from the public app'} />
    </div>
    <div className="o-grid-2">
      <Card><CardHeader title="Reports received" subtitle="Last 14 days, by submission date" />
        <div className="card-body">{data.total_reports ? <BarChart data={daily} caption="Reports received per day" labelEvery={2} /> : <EmptyState icon={FileText} title="No reports yet">Reports appear here as people submit them.</EmptyState>}</div></Card>
      <Card><CardHeader title="Review status" subtitle="Where every report stands" />
        <div className="card-body stack gap-6"><StackedBar label="Verification" segments={ver} />
          <div className="stack gap-3"><span className="t-eyebrow">By category</span>{cats.length ? <HBars rows={cats} /> : <span className="t-sm t-muted">No reports yet.</span>}</div></div></Card>
    </div>
    <div className="o-grid-2">
      <Card><CardHeader title="Report locations" subtitle="Reports that shared coordinates" action={<Button size="sm" variant="ghost" onClick={() => navigate('ops/map')}>Full map</Button>} />
        <MapView height={340} theme={ctx.theme} markers={reportMarkers(reports)} fitPoints={reports.filter((r) => r.latitude != null).map((r) => [r.latitude, r.longitude])} onMarkerClick={(id) => navigate(`ops/queue/${id}`)} label="Report locations" /></Card>
      <div className="stack gap-5">
        {wxOk && <Card><CardHeader title="Weather in your districts" subtitle="OpenWeather · current conditions and next-24 h rain" action={<Button size="sm" variant="ghost" onClick={() => navigate('ops/map')}>Live layers</Button>} />
          <div className="card-body stack gap-3">{REGIONS.map((r) => <DistrictWeatherRow key={r.value} region={r} />)}<span className="t-xs t-muted">Computer model, not an official warning. Compare with Open-Meteo on each case file.</span></div></Card>}
        <Card><CardHeader title="Data sources" action={<Button size="sm" variant="ghost" icon={Database} onClick={() => navigate('ops/sources')}>Manage</Button>} />
          <div className="card-body stack gap-3">{data.sources.map((s) => <div key={s.id} className="row between gap-3"><span className="stack"><span className="t-sm t-strong">{s.name}</span><span className="t-xs t-muted">{s.last_success_at ? `Last success ${timeAgo(s.last_success_at)}` : 'Never fetched'} · {s.observations} values</span></span><Badge tone={(FRESH[s.freshness] ?? FRESH.unknown).tone} dot>{(FRESH[s.freshness] ?? FRESH.unknown).label}</Badge></div>)}
            <span className="t-xs t-muted">River gauges and official warnings are not connected yet.</span></div></Card>
        <Card><CardHeader title="Recent activity" action={<Button size="sm" variant="ghost" onClick={() => navigate('ops/audit')}>Audit log</Button>} />
          <div className="card-body stack gap-3">{audit.length ? audit.map((a) => <div key={a.id} className="row between gap-3 t-sm"><span className="truncate"><strong>{a.actor}</strong> · {ACTIONS[a.action] ?? a.action}{auditTarget(a.details ?? {})}</span><span className="t-xs t-muted" style={{ flex: 'none' }}>{timeAgo(a.created_at)}</span></div>) : <span className="t-sm t-muted">No activity yet.</span>}</div></Card>
      </div>
    </div>
  </div>;
}
