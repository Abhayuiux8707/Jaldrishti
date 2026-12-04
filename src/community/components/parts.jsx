import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CloudRain, FlaskConical, Info, MapPin } from 'lucide-react';
import { Badge, Card, Skeleton } from '../../design/ui.jsx';
import { BarChart } from '../../design/charts.jsx';
import { OPERATIONAL, VERIFICATION, categoryOf, formatDateTime, parseUtc, timeAgo } from '../../shared/domain.js';
import { getRainSeries } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';

export function PageHead({ eyebrow, title, children, back, action }) {
  return <header className="page-head">
    {back && <button type="button" className="back-link" onClick={() => (typeof back === 'function' ? back() : navigate(back))}><ChevronLeft size={18} aria-hidden="true" />Back</button>}
    <div className="row between" style={{ alignItems: 'flex-end' }}>
      <div className="stack gap-2">{eyebrow && <span className="t-eyebrow">{eyebrow}</span>}<h1 className="t-h1">{title}</h1></div>
      {action}
    </div>
    {children && <p>{children}</p>}
  </header>;
}

export function StateBadges({ report, compact }) {
  const v = VERIFICATION[report.verification_state] ?? VERIFICATION.unverified;
  const o = OPERATIONAL[report.operational_state] ?? OPERATIONAL.new;
  return <div className="row-wrap gap-2">
    <Badge tone={v.tone} icon={v.icon}>{v.label}</Badge>
    {!compact && report.operational_state !== 'new' && <Badge tone={o.tone} icon={o.icon}>{o.label}</Badge>}
    {report.source_type === 'demo' && <Badge tone="demo" icon={FlaskConical}>Demo</Badge>}
  </div>;
}

export function ReportCard({ report, onClick }) {
  const c = categoryOf(report.category);
  const v = VERIFICATION[report.verification_state] ?? VERIFICATION.unverified;
  return <button type="button" className="card card-link" onClick={onClick ?? (() => navigate(`reports/${report.id}`))}>
    <div className="row gap-3" style={{ padding: 'var(--s-4)', alignItems: 'flex-start' }}>
      <span className={`avatar-icon tone-${v.tone}`}><c.icon aria-hidden="true" /></span>
      <div className="stack gap-2 grow">
        <div className="row between gap-2"><span className="t-strong">{c.label}</span><span className="t-xs t-muted" title={formatDateTime(report.created_at)}>{timeAgo(report.created_at)}</span></div>
        <span className="row gap-1 t-sm t-secondary"><MapPin size={14} aria-hidden="true" /><span className="truncate">{report.location_name || 'Location not shared'}</span></span>
        {report.description && <p className="t-sm t-secondary" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{report.description}</p>}
        <StateBadges report={report} />
      </div>
      <ChevronRight size={18} className="t-muted" aria-hidden="true" style={{ alignSelf: 'center' }} />
    </div>
  </button>;
}

/** Real model forecast for the selected area, or an honest explanation of why there is none. */
export function useRain(region) {
  const [state, setState] = useState({ status: 'loading', points: [] });
  useEffect(() => {
    let live = true;
    setState({ status: 'loading', points: [] });
    getRainSeries(region.center[0], region.center[1]).then((r) => {
      if (!live) return;
      const now = Date.now() - 3600e3;
      const points = r.data.filter((p) => parseUtc(p.observation_time).getTime() >= now).slice(0, 24);
      setState({ status: points.length ? 'ready' : 'empty', points, source: r.data[0]?.source, attribution: r.data[0]?.attribution, ingested: r.data.length ? r.data.reduce((a, p) => (p.ingestion_time > a ? p.ingestion_time : a), r.data[0].ingestion_time) : null });
    }).catch(() => live && setState({ status: 'error', points: [] }));
    return () => { live = false; };
  }, [region.value]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

export function rainSummary(points) {
  const total = points.reduce((s, p) => s + p.value, 0);
  const peak = points.reduce((m, p) => (p.value > m.value ? p : m), points[0] ?? { value: 0 });
  // Descriptive bands for hourly model rain (mm/h), used only to describe the forecast in words — not a warning.
  const band = peak.value >= 7.5 ? { label: 'Heavy bursts possible', tone: 'warning' } : peak.value >= 2.5 ? { label: 'Moderate rain expected', tone: 'advisory' } : total > 0.2 ? { label: 'Light rain expected', tone: 'info' } : { label: 'Little or no rain forecast', tone: 'neutral' };
  return { total: Math.round(total * 10) / 10, peak, band };
}

export function RainOutlook({ region, rain }) {
  if (rain.status === 'loading') return <Card pad><div className="stack gap-3"><Skeleton width="40%" /><Skeleton height={140} /></div></Card>;
  const head = <div className="row between" style={{ alignItems: 'flex-start' }}>
    <div className="stack gap-1"><span className="t-eyebrow">Rain outlook · next 24 h</span><h2 className="card-title">{region.label}, {region.region}</h2></div>
    <CloudRain className="t-muted" aria-hidden="true" />
  </div>;
  if (rain.status !== 'ready') return <Card pad><div className="stack gap-4">{head}
    <div className="callout tone-neutral"><Info aria-hidden="true" /><div className="t-sm">{rain.status === 'error' ? 'The forecast service could not be reached. This does not mean no rain is expected.' : 'No forecast has been loaded for this area yet. Missing data does not mean dry or safe conditions.'}</div></div>
  </div></Card>;
  const { total, peak, band } = rainSummary(rain.points);
  return <Card pad><div className="stack gap-4">{head}
    <div className="row-wrap gap-5">
      <div className="stack gap-1"><span className="t-xs t-muted">Total</span><span className="t-h2 t-num">{total}<span className="t-sm t-muted"> mm</span></span></div>
      <div className="stack gap-1"><span className="t-xs t-muted">Wettest hour</span><span className="t-h2 t-num">{peak.value}<span className="t-sm t-muted"> mm · {new Date(parseUtc(peak.observation_time)).toLocaleTimeString([], { hour: 'numeric' })}</span></span></div>
      <Badge tone={band.tone} size="lg" style={{ alignSelf: 'center' }}>{band.label}</Badge>
    </div>
    <BarChart data={rain.points.map((p) => ({ value: p.value, label: parseUtc(p.observation_time).toLocaleTimeString([], { hour: 'numeric' }), tip: formatDateTime(p.observation_time) }))} unit=" mm" labelEvery={4} height={150} formatValue={(v) => (Math.round(v * 10) / 10).toString()} caption={`Hourly forecast rainfall for ${region.label}`} />
    <p className="t-xs t-muted">Weather-model forecast, not a measurement or an official warning. {rain.attribution} Updated {timeAgo(rain.ingested)}.</p>
  </div></Card>;
}
