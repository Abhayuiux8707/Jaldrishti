import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CloudRain, FlaskConical, Info, MapPin } from 'lucide-react';
import { Badge, Card, Skeleton } from '../../design/ui.jsx';
import { BarChart } from '../../design/charts.jsx';
import { OPERATIONAL, VERIFICATION, categoryOf, formatDateTime, parseUtc, timeAgo } from '../../shared/domain.js';
import { getRainGrid } from '../../shared/api/client.js';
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

/** Real model forecast for the selected area (the grid cell nearest the area centre), or an honest reason why there is none. */
export function useRain(region) {
  const [state, setState] = useState({ status: 'loading', points: [] });
  useEffect(() => {
    let live = true;
    setState({ status: 'loading', points: [] });
    getRainGrid(region.bounds, 24).then((r) => {
      if (!live) return;
      const g = r.data;
      if (!g.cells.length) { setState({ status: 'empty', points: [] }); return; }
      const [lat, lon] = region.center;
      const cell = g.cells.reduce((best, c) => ((c.latitude - lat) ** 2 + (c.longitude - lon) ** 2 < (best.latitude - lat) ** 2 + (best.longitude - lon) ** 2 ? c : best));
      const points = g.times.map((t, i) => ({ observation_time: t, value: cell.values[i] })).filter((p) => p.value != null).slice(0, 24);
      setState({ status: points.length ? 'ready' : 'empty', points, grid: g, source: g.source, attribution: g.attribution, ingested: g.ingested_at });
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

export const rainColor = (mm) => (mm == null ? 'transparent' : mm < 0.1 ? 'var(--border)' : mm < 0.5 ? '#bfe3f2' : mm < 2.5 ? '#5fb8dd' : mm < 7.5 ? '#1b7db0' : mm < 15 ? '#f08c00' : '#e5484d');
export const RAIN_LEGEND = [['<0.5', '#bfe3f2'], ['0.5–2.5', '#5fb8dd'], ['2.5–7.5', '#1b7db0'], ['7.5–15', '#f08c00'], ['15+', '#e5484d']];
const ADVICE = {
  'Heavy bursts possible': { tone: 'warning', text: 'Avoid river paths, causeways and hill roads during the wettest hours.', to: 'prepare' },
  'Moderate rain expected': { tone: 'advisory', text: 'Keep drains clear and watch streams near you.', to: 'prepare' },
  'Light rain expected': { tone: 'info', text: 'Little risk from rain alone. Conditions can still change.', to: null },
  'Little or no rain forecast': { tone: 'neutral', text: 'The model shows little rain. This is not an all-clear.', to: null },
};

/** 24-hour "rain clock": each wedge is one hour from now, coloured by forecast intensity. */
export function RainClock({ points }) {
  const [active, setActive] = useState(null);
  const { total, band } = rainSummary(points);
  const R = 92; const r0 = 58; const n = 24;
  const wedge = (i) => { const a0 = (i / n) * 2 * Math.PI - Math.PI / 2 + 0.012; const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2 - 0.012; const p = (rad, a) => `${100 + rad * Math.cos(a)} ${100 + rad * Math.sin(a)}`; return `M${p(r0, a0)} L${p(R, a0)} A${R} ${R} 0 0 1 ${p(R, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`; };
  const pt = active != null ? points[active] : null;
  return <svg viewBox="-18 -8 236 216" role="img" aria-label={`Rain clock: ${total} millimetres expected over the next 24 hours. ${band.label}.`} onMouseLeave={() => setActive(null)} style={{ width: '100%', maxWidth: 240, margin: '0 auto', display: 'block' }}>
    {Array.from({ length: n }, (_, i) => { const p = points[i]; return <path key={i} d={wedge(i)} fill={p ? rainColor(p.value) : 'var(--bg-subtle)'} stroke={active === i ? 'var(--text)' : 'none'} strokeWidth="1.5" onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} style={{ cursor: 'pointer', transition: 'opacity 200ms', opacity: active == null || active === i ? 1 : 0.55 }} />; })}
    {[0, 6, 12, 18].map((h) => { const a = (h / n) * 2 * Math.PI - Math.PI / 2; return <text key={h} x={100 + 104 * Math.cos(a)} y={100 + 104 * Math.sin(a) + 3} textAnchor="middle" fontSize="8" fill="var(--text-muted)" fontWeight="600">{h === 0 ? 'now' : `+${h}h`}</text>; })}
    <text x="100" y={pt ? 92 : 96} textAnchor="middle" fontSize={pt ? 11 : 26} fontWeight="800" fill="var(--text)">{pt ? parseUtc(pt.observation_time).toLocaleTimeString([], { hour: 'numeric' }) : total}</text>
    <text x="100" y={pt ? 110 : 112} textAnchor="middle" fontSize={pt ? 16 : 10} fontWeight={pt ? 800 : 600} fill={pt ? 'var(--text)' : 'var(--text-muted)'}>{pt ? `${pt.value} mm` : 'mm · 24 h'}</text>
  </svg>;
}

export function RainOutlook({ region, rain, compact }) {
  const [view, setView] = useState('clock');
  if (rain.status === 'loading') return <Card pad><div className="stack gap-3"><Skeleton width="40%" /><Skeleton height={180} /></div></Card>;
  const head = <div className="row between" style={{ alignItems: 'flex-start' }}>
    <div className="stack gap-1"><span className="t-eyebrow">Rain · next 24 hours</span><h2 className="card-title">{region.label}, {region.region}</h2></div>
    {rain.status === 'ready' && <div className="seg" role="group" aria-label="Rain view"><button type="button" aria-pressed={view === 'clock'} onClick={() => setView('clock')}>Clock</button><button type="button" aria-pressed={view === 'bars'} onClick={() => setView('bars')}>Hourly</button></div>}
  </div>;
  if (rain.status !== 'ready') return <Card pad><div className="stack gap-4">{head}
    <div className="callout tone-neutral"><Info aria-hidden="true" /><div className="t-sm">{rain.status === 'error' ? 'The forecast service could not be reached. This does not mean no rain is expected.' : 'No forecast has been loaded for this area yet. Missing data does not mean dry or safe conditions.'}</div></div>
  </div></Card>;
  const { total, peak, band } = rainSummary(rain.points);
  const advice = ADVICE[band.label];
  return <Card pad><div className="stack gap-4">{head}
    {view === 'clock' ? <div className="rain-clock">
      <RainClock points={rain.points} />
      <div className="stack gap-3">
        <Badge tone={band.tone} size="lg" style={{ alignSelf: 'flex-start' }}>{band.label}</Badge>
        <div className="row-wrap gap-5">
          <div className="stack gap-1"><span className="t-xs t-muted">Total</span><span className="t-h2 t-num">{total}<span className="t-sm t-muted"> mm</span></span></div>
          <div className="stack gap-1"><span className="t-xs t-muted">Wettest hour</span><span className="t-h2 t-num">{peak.value}<span className="t-sm t-muted"> mm · {parseUtc(peak.observation_time).toLocaleTimeString([], { hour: 'numeric' })}</span></span></div>
        </div>
        {advice && <div className={`callout tone-${advice.tone}`}><Info aria-hidden="true" /><div className="t-sm stack gap-2"><span>{advice.text}</span>{advice.to && <button type="button" className="back-link" style={{ minHeight: 0, color: 'inherit', textDecoration: 'underline' }} onClick={() => navigate(advice.to)}>See what to do</button>}</div></div>}
        {!compact && <div className="stack gap-1"><div className="rain-scale" aria-hidden="true">{RAIN_LEGEND.map(([l, c]) => <span key={l} style={{ background: c }} />)}</div><div className="row between t-xs t-muted"><span>light</span><span>mm per hour</span><span>very heavy</span></div></div>}
      </div>
    </div> : <BarChart data={rain.points.map((p) => ({ value: p.value, label: parseUtc(p.observation_time).toLocaleTimeString([], { hour: 'numeric' }), tip: formatDateTime(p.observation_time) }))} unit=" mm" labelEvery={4} height={170} formatValue={(v) => (Math.round(v * 10) / 10).toString()} caption={`Hourly forecast rainfall for ${region.label}`} />}
    <p className="t-xs t-muted">Weather-model forecast, not a measurement or an official warning. {rain.attribution} Updated {timeAgo(rain.ingested)}.</p>
  </div></Card>;
}
