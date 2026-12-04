import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, ArrowLeft, CloudRain, Gauge, MapPin, MessageSquare, Mountain, Search, Siren, Users, UserPlus } from 'lucide-react';
import { Badge, Button, Callout, Card, CardHeader, Dialog, EmptyState, Field, Select, Skeleton, Tabs, useToast } from '../../design/ui.jsx';
import { BarChart } from '../../design/charts.jsx';
import { OPERATIONAL, SEVERITY, TRANSITIONS, VERIFICATION, categoryOf, formatDateTime, formatTime, timeAgo } from '../../shared/domain.js';
import { ApiError, opsAssign, opsNote, opsReport, opsReports, opsSetOperational, opsVerify } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';
import MapView from '../../shared/map/MapView.jsx';
import { reportMarkers } from './Overview.jsx';
import { freshIds, isUrgent } from '../LiveAlerts.jsx';
import { SourceCompare } from '../../shared/weather/live.jsx';

const SIGNAL_ICON = { location: MapPin, nearby_reports: Users, rain_forecast: CloudRain, river_gauge: Gauge, official_alerts: Siren, terrain: Mountain };
const SIGNAL_STATE = { available: { label: 'Available', tone: 'success' }, none_found: { label: 'None found', tone: 'neutral' }, stale: { label: 'Stale', tone: 'warning' }, missing: { label: 'Missing', tone: 'advisory' }, not_connected: { label: 'Not connected', tone: 'neutral' } };
const METHODS = [{ value: 'phone_callback', label: 'Called the reporter' }, { value: 'field_team', label: 'Field team confirmed' }, { value: 'cross_reference', label: 'Matches other reports' }, { value: 'official_source', label: 'Matches official source' }, { value: 'media_review', label: 'Photo / media review' }, { value: 'other', label: 'Other' }];
const DECISIONS = { verified: 'Verify report', rejected: 'Mark not confirmed', needs_more_information: 'Request more information', duplicate: 'Mark as duplicate', under_review: 'Start review' };
const TEAMS = ['District EOC', 'SDRF team', 'NDRF team', 'Fire & Emergency', 'Police', 'PWD / Roads', 'Health team', 'Revenue officials'];
const errText = (e) => (e instanceof ApiError ? e.message : 'The server could not be reached.');

export function StateBadge({ map, value }) { const s = map[value] ?? Object.values(map)[0]; return <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge>; }

export default function Queue({ ctx, route }) {
  const selectedId = route[2];
  const [scope, setScope] = useState('queue');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const load = useCallback(() => {
    const params = scope === 'queue' ? { queue: true } : scope === 'verified' ? { verification_status: 'verified' } : {};
    opsReports({ ...params, ...(q ? { q } : {}) }).then((r) => setRows(r.data)).catch(() => setRows([]));
  }, [scope, q]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { window.addEventListener('jaldrishti:ops-new', load); return () => window.removeEventListener('jaldrishti:ops-new', load); }, [load]);

  return <div className="queue-layout" data-detail={Boolean(selectedId)}>
    <div className="queue-list">
      <div className="stack gap-3" style={{ padding: 'var(--s-4)', borderBottom: '1px solid var(--border)' }}>
        <Tabs label="Queue filter" value={scope} onChange={setScope} tabs={[{ value: 'queue', label: 'To review' }, { value: 'verified', label: 'Verified' }, { value: 'all', label: 'All' }]} />
        <div className="input-icon"><Search aria-hidden="true" /><input className="input" type="search" placeholder="Search reference, place, text" aria-label="Search reports" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="queue-scroll">
        {rows == null ? <div className="stack gap-3" style={{ padding: 16 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={64} />)}</div>
          : rows.length === 0 ? <EmptyState title={scope === 'queue' ? 'Queue is clear' : 'No reports'}>{scope === 'queue' ? 'Nothing is waiting for review.' : 'No reports match.'}</EmptyState>
          : rows.map((r) => { const C = categoryOf(r.category); const sev = SEVERITY.find((s) => s.value === r.reporter_severity);
            return <button key={r.id} type="button" className="list-item" aria-current={r.id === selectedId ? 'true' : undefined} onClick={() => navigate(`ops/queue/${r.id}`)} style={{ padding: 'var(--s-4)', alignItems: 'flex-start', background: r.id === selectedId ? 'var(--accent-soft)' : undefined }}>
              <span className={`avatar-icon sm tone-${(VERIFICATION[r.verification_state] ?? {}).tone}`}><C.icon aria-hidden="true" /></span>
              <span className="stack gap-1 grow" style={{ minWidth: 0 }}>
                <span className="row between gap-2"><span className="t-strong truncate">{C.label}</span><span className="t-xs t-muted" style={{ flex: 'none' }}>{timeAgo(r.created_at)}</span></span>
                <span className="t-sm t-secondary truncate">{r.location_name ?? 'No location name'}</span>
                <span className="row-wrap gap-1">{freshIds.has(r.id) && <Badge tone={isUrgent(r) ? 'critical' : 'info'}>{isUrgent(r) ? 'New · urgent' : 'New'}</Badge>}{r.source_type === 'demo' && <Badge tone="demo">Demo</Badge>}<StateBadge map={VERIFICATION} value={r.verification_state} />{sev && sev.value !== 'unknown' && <Badge tone={sev.tone}>{sev.label}</Badge>}</span>
              </span>
            </button>; })}
      </div>
    </div>
    {selectedId ? <CaseFile key={selectedId} id={selectedId} ctx={ctx} onChanged={() => { load(); ctx.refreshCounts(); }} /> : <div className="case"><EmptyState icon={Search} title="Select a report">Pick a report from the list to see its details, evidence and history.</EmptyState></div>}
  </div>;
}

function CaseFile({ id, ctx, onChanged }) {
  const toast = useToast();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const reload = useCallback(() => opsReport(id).then(setD).catch((e) => setError(errText(e))), [id]);
  useEffect(() => { reload(); }, [reload]);
  if (error) return <div className="case"><Callout tone="critical">{error}</Callout></div>;
  if (!d) return <div className="case"><Skeleton height={40} /><Skeleton height={300} /></div>;
  const r = d.data; const C = categoryOf(r.category);
  const after = () => { reload(); onChanged(); };
  const nextVer = TRANSITIONS.verification[r.verification_state] ?? [];
  const nextOps = TRANSITIONS.operational[r.operational_state] ?? [];
  const rain = d.context.signals.find((s) => s.id === 'rain_forecast');
  const timeline = [...d.history.map((h) => ({ ...h, kind: 'status' })), ...d.notes.map((n) => ({ ...n, kind: 'note' })), ...d.assignments.map((a) => ({ ...a, kind: 'assign' }))].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return <div className="case">
    <button type="button" className="back-link o-menu-btn" onClick={() => navigate('ops/queue')}><ArrowLeft size={16} aria-hidden="true" />Back to queue</button>
    <div className="row between wrap gap-3">
      <div className="row gap-3"><span className="avatar-icon tone-brand"><C.icon aria-hidden="true" /></span>
        <div className="stack gap-1"><h2 className="t-h3">{C.label} · {r.location_name ?? 'Unnamed location'}</h2><span className="t-sm t-muted">{r.report_number} · received {formatDateTime(r.created_at)}{r.observed_at ? ` · observed ${formatTime(r.observed_at)}` : ''}</span></div></div>
      <div className="row-wrap gap-2">{r.source_type === 'demo' && <Badge tone="demo">Demo data</Badge>}<StateBadge map={VERIFICATION} value={r.verification_state} /><StateBadge map={OPERATIONAL} value={r.operational_state} />{r.assigned_team && <Badge tone="info" icon={Users}>{r.assigned_team}</Badge>}</div>
    </div>

    <Card pad><div className="stack gap-4">
      <div className="stack gap-2"><span className="t-eyebrow">Review</span>
        <div className="row-wrap gap-2">{nextVer.length ? nextVer.map((v) => <Button key={v} size="sm" variant={v === 'verified' ? 'success' : v === 'under_review' ? 'primary' : 'secondary'} onClick={() => setDialog({ type: 'verify', result: v })}>{DECISIONS[v]}</Button>) : <span className="t-sm t-muted">No review moves available.</span>}</div></div>
      <div className="stack gap-2"><span className="t-eyebrow">Response {ctx.canCoordinate ? '' : '· coordinators only'}</span>
        <div className="row-wrap gap-2">{nextOps.map((o) => <Button key={o} size="sm" disabled={!ctx.canCoordinate} onClick={() => setDialog({ type: 'ops', to: o })}>{OPERATIONAL[o].label}</Button>)}
          <Button size="sm" variant="ghost" icon={UserPlus} disabled={!ctx.canCoordinate} onClick={() => setDialog({ type: 'assign' })}>Assign team</Button>
          <Button size="sm" variant="ghost" icon={MessageSquare} onClick={() => setDialog({ type: 'note' })}>Add note</Button></div></div>
    </div></Card>

    <div className="case-grid">
      <div className="stack gap-5">
        <Card><CardHeader title="Report" />
          <div className="card-body stack gap-4"><p style={{ whiteSpace: 'pre-wrap' }}>{r.description || <span className="t-muted">No description given.</span>}</p>
            <dl className="kv"><dt>Reporter severity</dt><dd>{SEVERITY.find((s) => s.value === r.reporter_severity)?.label ?? 'Not given'}</dd><dt>Location</dt><dd>{r.location_name ?? '—'} · {r.location_precision.replace(/_/g, ' ')} via {r.location_source.replace(/_/g, ' ')}</dd>{r.latitude != null && <><dt>Coordinates</dt><dd className="t-num">{r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}</dd></>}<dt>Area</dt><dd>{[r.district, r.state_or_region, r.country_code].filter(Boolean).join(', ') || '—'}</dd></dl></div></Card>
        {r.latitude != null && <Card><CardHeader title="Location and nearby reports" subtitle="Within 10 km and ±72 hours" />
          <MapView height={300} theme={ctx.theme} center={[r.latitude, r.longitude]} zoom={11}
            markers={reportMarkers([r], r.id)} label="Report location" /></Card>}
        <Card><CardHeader title="History" />
          <div className="card-body">{timeline.length ? <ol className="timeline">{timeline.map((t) => <li key={t.id}><span className={`timeline-dot tone-${t.kind === 'note' ? 'info' : t.kind === 'assign' ? 'brand' : ((VERIFICATION[t.new_status] ?? OPERATIONAL[t.new_status])?.tone ?? 'success')}`}>{t.kind === 'note' ? <MessageSquare aria-hidden="true" /> : t.kind === 'assign' ? <Users aria-hidden="true" /> : <Gauge aria-hidden="true" />}</span><div className="stack gap-1"><span className="t-sm t-strong">{t.kind === 'note' ? `Note by ${t.author}` : t.kind === 'assign' ? `Assigned to ${t.team}` : `${t.dimension === 'verification' ? 'Review' : t.dimension === 'operational' ? 'Response' : 'Delivery'}: ${(VERIFICATION[t.new_status] ?? OPERATIONAL[t.new_status])?.label ?? t.new_status}`}</span>
            <span className="t-sm t-secondary">{t.kind === 'note' ? t.body : t.kind === 'assign' ? (t.note || `by ${t.assigned_by}`) : t.reason}</span><span className="t-xs t-muted">{t.kind === 'status' ? `${t.changed_by} · ` : ''}{formatDateTime(t.created_at)}</span></div></li>)}</ol> : <span className="t-sm t-muted">No history.</span>}</div></Card>
      </div>
      <div className="stack gap-5">
        <Card><CardHeader title="Evidence signals" subtitle={d.context.note} />
          <div className="card-body">{d.context.signals.map((s) => { const I = SIGNAL_ICON[s.id] ?? MapPin; const st = SIGNAL_STATE[s.state] ?? SIGNAL_STATE.missing;
            return <div key={s.id} className="signal"><span className="avatar-icon sm tone-neutral"><I aria-hidden="true" /></span>
              <span className="stack gap-1"><span className="t-sm t-strong">{s.label}{s.value != null && <span className="t-num"> · {s.value}{s.unit ? ` ${s.unit}` : ''}</span>}</span><span className="t-xs t-muted">{s.detail}</span></span>
              <Badge tone={st.tone}>{st.label}</Badge></div>; })}
            {rain?.series?.length > 0 && <div className="stack gap-2" style={{ marginTop: 'var(--s-3)' }}><span className="t-eyebrow">Hourly forecast rain (mm)</span>
              <BarChart height={130} data={rain.series.map((p) => ({ value: p.value, label: formatTime(p.time), tip: formatDateTime(p.time) }))} labelEvery={6} unit=" mm" caption="Forecast hourly rainfall" /><span className="t-xs t-muted">Source: {rain.source}</span></div>}
            {r.latitude != null && <div style={{ marginTop: 'var(--s-4)' }}><SourceCompare center={[Math.round(r.latitude * 100) / 100, Math.round(r.longitude * 100) / 100]} openMeteoMm={rain?.series?.length ? Math.round(rain.series.slice(0, 24).reduce((t, p) => t + (p.value ?? 0), 0) * 10) / 10 : null} /></div>}
          </div></Card>
        {d.context.nearby_reports.length > 0 && <Card><CardHeader title="Nearby reports" />
          <div>{d.context.nearby_reports.map((n) => <button key={n.id} type="button" className="list-item" onClick={() => navigate(`ops/queue/${n.id}`)} style={{ padding: 'var(--s-3) var(--s-5)' }}>
            <span className="stack grow"><span className="t-sm t-strong">{categoryOf(n.category).label} · {n.distance_km} km</span><span className="t-xs t-muted">{n.report_number} · {timeAgo(n.created_at)}</span></span><StateBadge map={VERIFICATION} value={n.verification_state} /></button>)}</div></Card>}
        <Card><CardHeader title={<span className="row gap-2"><Sparkles size={16} aria-hidden="true" style={{ color: '#7c3aed' }} />Possible duplicates</span>} subtitle="Suggested by text, distance and time matching. You decide." />
          <div className="card-body">{d.context.similar_reports?.length ? d.context.similar_reports.map((m) => <div key={m.id} className="similar">
            <div className="row between gap-2"><button type="button" className="back-link" style={{ minHeight: 0, color: 'var(--accent-text)' }} onClick={() => navigate(`ops/queue/${m.id}`)}>{categoryOf(m.category).label} · {m.report_number}</button><span className="t-sm t-strong t-num">{Math.round(m.score * 100)}%</span></div>
            <div className="score-bar" aria-hidden="true"><span style={{ width: `${m.score * 100}%` }} /></div>
            <span className="t-xs t-muted">{m.reasons.join(' · ')}</span>
            {m.description && <span className="t-sm t-secondary">“{m.description}”</span>}
          </div>) : <span className="t-sm t-muted">No similar reports in the last 7 days.</span>}</div></Card>
        {d.verification_records.length > 0 && <Card><CardHeader title="Review records" /><div className="card-body stack gap-3">{d.verification_records.map((v) => <div key={v.id} className="stack gap-1"><span className="row gap-2"><StateBadge map={VERIFICATION} value={v.result} /><span className="t-xs t-muted">{v.reviewer} · {timeAgo(v.created_at)}</span></span><span className="t-sm">{METHODS.find((m) => m.value === v.method)?.label ?? v.method}{v.notes ? ` — ${v.notes}` : ''}</span></div>)}</div></Card>}
      </div>
    </div>
    <ActionDialog dialog={dialog} report={r} onClose={() => setDialog(null)} onDone={(msg) => { setDialog(null); toast(msg, 'success'); after(); }} />
  </div>;
}

function ActionDialog({ dialog, report, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState('phone_callback');
  const [team, setTeam] = useState(TEAMS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setReason(''); setError(''); }, [dialog]);
  if (!dialog) return null;
  const title = dialog.type === 'verify' ? DECISIONS[dialog.result] : dialog.type === 'ops' ? `Move to “${OPERATIONAL[dialog.to].label}”` : dialog.type === 'assign' ? 'Assign a team' : 'Add an internal note';
  const needsReason = dialog.type !== 'assign';
  async function submit(e) {
    e.preventDefault(); if (needsReason && reason.trim().length < 3) { setError('Please give a short reason (at least 3 characters).'); return; }
    setBusy(true); setError('');
    try {
      if (dialog.type === 'verify') await opsVerify(report.id, { result: dialog.result, method, reason: reason.trim(), notes: '' });
      else if (dialog.type === 'ops') await opsSetOperational(report.id, dialog.to, reason.trim());
      else if (dialog.type === 'assign') await opsAssign(report.id, team, reason.trim());
      else await opsNote(report.id, reason.trim());
      onDone(dialog.type === 'assign' ? `Assigned to ${team}. Recorded in JALDRISHTI only — no dispatch system is connected.` : 'Saved and added to the audit log.');
    } catch (err) { setError(errText(err)); } finally { setBusy(false); }
  }
  return <Dialog open onClose={onClose} title={title} description={`${report.report_number} · this action is recorded under your name.`}
    footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={submit}>Confirm</Button></>}>
    <form onSubmit={submit} className="stack gap-4">
      {error && <Callout tone="critical">{error}</Callout>}
      {dialog.type === 'verify' && dialog.result !== 'under_review' && <Field label="How was this checked?"><Select value={method} onChange={(e) => setMethod(e.target.value)} options={METHODS} /></Field>}
      {dialog.type === 'assign' && <Field label="Team"><Select value={team} onChange={(e) => setTeam(e.target.value)} options={TEAMS.map((t) => ({ value: t, label: t }))} /></Field>}
      <Field label={dialog.type === 'note' ? 'Note' : dialog.type === 'assign' ? 'Instructions' : 'Reason'} optional={!needsReason} hint={dialog.type === 'verify' && dialog.result === 'verified' ? 'Verification is shown publicly. Only verify what a person has confirmed.' : undefined}>
        <textarea className="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </form>
  </Dialog>;
}
