import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Plus, Send, Smartphone, StopCircle, Trash2, X } from 'lucide-react';
import { Badge, Button, Callout, Card, CardHeader, Dialog, EmptyState, Field, Segmented, Select, Skeleton, useToast } from '../../design/ui.jsx';
import { REGIONS, formatDateTime, timeAgo } from '../../shared/domain.js';
import { ApiError, opsAlerts, opsEndAlert, opsIssueAlert } from '../../shared/api/client.js';
import { ALERT_KIND, ALERT_LEVEL, ALERT_TEMPLATES, AlertNotice, fillTemplate } from '../../shared/alerts.jsx';

const STATE = { active: { label: 'Live', tone: 'critical' }, ended: { label: 'Ended', tone: 'neutral' }, expired: { label: 'Expired', tone: 'neutral' } };
const errText = (e) => (e instanceof ApiError ? e.message : 'The server could not be reached.');

export default function Alerts({ ctx }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [district, setDistrict] = useState('Chamoli');
  const [form, setForm] = useState(() => fillTemplate(ALERT_TEMPLATES[0], 'Chamoli'));
  const [template, setTemplate] = useState(ALERT_TEMPLATES[0].id);
  const [demo, setDemo] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [ending, setEnding] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => opsAlerts().then((r) => setRows(r.data)).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);

  const pick = (id, d = district) => { const t = ALERT_TEMPLATES.find((x) => x.id === id); setTemplate(id); setForm(fillTemplate(t, d)); };
  const setD = (d) => { setDistrict(d); pick(template, d); };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const preview = { ...form, demo, issuer: `${district} district control room`, issued_at: new Date().toISOString(), valid_until: new Date(Date.now() + form.valid_hours * 3600e3).toISOString() };

  async function send() {
    setBusy(true);
    try {
      await opsIssueAlert({ district, severity: form.severity, category: form.category, title: form.title, description: form.description, actions: form.actions.filter(Boolean), valid_hours: Number(form.valid_hours), demo });
      toast(`Alert sent to everyone in ${district}.`, 'success'); setConfirm(false); load();
    } catch (e) { toast(errText(e), 'critical'); } finally { setBusy(false); }
  }
  async function end() {
    setBusy(true);
    try { await opsEndAlert(ending.id, reason); toast('Alert ended. Phones will stop showing it.', 'success'); setEnding(null); setReason(''); load(); }
    catch (e) { toast(errText(e), 'critical'); } finally { setBusy(false); }
  }

  const live = (rows ?? []).filter((a) => a.state === 'active');
  const past = (rows ?? []).filter((a) => a.state !== 'active');
  return <div className="o-content">
    <div className="stack gap-1"><h2 className="o-title">Community alerts</h2><span className="t-sm t-muted">Send a short, clear message to everyone using JALDRISHTI in one district. It appears on their phones within about 20 seconds and is recorded under your name.</span></div>

    {live.length > 0 && <Card><CardHeader title={`Live now · ${live.length}`} subtitle="People in these districts are seeing these alerts" />
      <div className="card-body stack gap-3">{live.map((a) => <div key={a.id} className="alert-row">
        <AlertNotice alert={a} compact />
        <Button size="sm" variant="secondary" icon={StopCircle} disabled={!ctx.canCoordinate} onClick={() => setEnding(a)}>End alert</Button>
      </div>)}</div></Card>}

    <div className="alert-compose">
      <Card><CardHeader title="New alert" subtitle="Start from a template, then edit the words" />
        <div className="card-body stack gap-5">
          {!ctx.canCoordinate && <Callout tone="advisory">Only coordinators and administrators can send alerts.</Callout>}
          <Field label="District"><Segmented label="District" value={district} onChange={setD} options={REGIONS.map((r) => ({ value: r.label, label: r.label }))} /></Field>
          <div className="stack gap-2"><span className="t-sm t-strong">Template</span>
            <div className="template-grid">{ALERT_TEMPLATES.map((t) => { const L = ALERT_LEVEL[t.severity]; const K = ALERT_KIND[t.category]; return <button key={t.id} type="button" className={`template-btn tone-${L.tone}`} aria-pressed={template === t.id} onClick={() => pick(t.id)}><K.icon aria-hidden="true" /><span className="stack"><span className="t-sm t-strong">{t.label}</span><span className="t-xs t-muted">{L.label} · {t.valid_hours} h</span></span></button>; })}</div>
          </div>
          <div className="row-wrap gap-4">
            <Field label="Level"><Segmented label="Level" value={form.severity} onChange={(v) => set({ severity: v })} options={Object.entries(ALERT_LEVEL).map(([value, l]) => ({ value, label: l.label }))} /></Field>
            <Field label="Lasts"><Select value={String(form.valid_hours)} onChange={(e) => set({ valid_hours: Number(e.target.value) })} options={[1, 3, 6, 12, 24, 48].map((h) => ({ value: String(h), label: `${h} hours` }))} /></Field>
          </div>
          <span className="t-xs t-muted" style={{ marginTop: -12 }}>{ALERT_LEVEL[form.severity].help}</span>
          <Field label="Headline"><input className="input" maxLength={140} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label="Message" hint="Plain words. Say what is happening and where."><textarea className="textarea" rows={3} maxLength={1200} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
          <div className="stack gap-2"><span className="t-sm t-strong">What people should do</span>
            {form.actions.map((a, i) => <div key={i} className="row gap-2"><input className="input grow" maxLength={160} value={a} aria-label={`Action ${i + 1}`} onChange={(e) => set({ actions: form.actions.map((x, j) => (j === i ? e.target.value : x)) })} /><button type="button" className="icon-btn" aria-label={`Remove action ${i + 1}`} onClick={() => set({ actions: form.actions.filter((_, j) => j !== i) })}><X aria-hidden="true" /></button></div>)}
            {form.actions.length < 6 && <Button size="sm" variant="ghost" icon={Plus} onClick={() => set({ actions: [...form.actions, ''] })} style={{ alignSelf: 'flex-start' }}>Add a step</Button>}
          </div>
          <label className="row gap-2 t-sm"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Label as <strong>Demo</strong> (for presentations and training)</label>
          <Button variant="danger" size="lg" icon={Send} disabled={!ctx.canCoordinate || form.title.length < 4 || form.description.length < 10} onClick={() => setConfirm(true)}>Send to {district}</Button>
        </div></Card>
      <div className="stack gap-3 alert-preview-col">
        <span className="t-eyebrow row gap-2"><Smartphone size={14} aria-hidden="true" />What people will see</span>
        <div className="phone-frame"><div className="phone-notch" /><div className="phone-screen"><span className="phone-time">{new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><AlertNotice alert={preview} /></div></div>
      </div>
    </div>

    <Card><CardHeader title="Earlier alerts" subtitle="Ended or expired. Kept for the record." />
      {rows == null ? <div className="card-body"><Skeleton height={80} /></div> : past.length === 0 ? <EmptyState icon={Megaphone} title="No earlier alerts">Alerts you send will be listed here after they end.</EmptyState>
        : <div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Sent</th><th>District</th><th>Alert</th><th>By</th><th>Status</th></tr></thead>
          <tbody>{past.map((a) => <tr key={a.id}><td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(a.issued_at)}</td><td>{a.district ?? '—'}</td><td><span className="t-strong">{a.title}</span> <Badge tone={ALERT_LEVEL[a.severity]?.tone}>{ALERT_LEVEL[a.severity]?.label}</Badge>{a.demo && <> <Badge tone="demo">Demo</Badge></>}</td><td>{a.issued_by ?? '—'}</td><td><Badge tone={STATE[a.state]?.tone}>{STATE[a.state]?.label ?? a.state}</Badge>{a.end_reason && <span className="t-xs t-muted"> · {a.end_reason}</span>}</td></tr>)}</tbody></table></div>}
    </Card>

    <Dialog open={confirm} onClose={() => setConfirm(false)} title={`Send this alert to ${district}?`} description="Everyone with JALDRISHTI set to this district will see it on their phone. It is recorded under your name in the audit log."
      footer={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" icon={Send} loading={busy} onClick={send}>Send alert</Button></>}>
      <AlertNotice alert={preview} />
    </Dialog>
    <Dialog open={Boolean(ending)} onClose={() => setEnding(null)} title="End this alert?" description="Phones will stop showing it. Give a short reason for the record."
      footer={<><Button onClick={() => setEnding(null)}>Cancel</Button><Button variant="primary" icon={Trash2} loading={busy} disabled={reason.trim().length < 3} onClick={end}>End alert</Button></>}>
      <Field label="Reason"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. River level falling, all clear" /></Field>
    </Dialog>
  </div>;
}
