import React, { Suspense, lazy, useState } from 'react';
import { Sparkles, ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, CloudOff, Crosshair, ListChecks, LocateFixed, MapPin, MousePointerClick, PencilLine, Send, TriangleAlert } from 'lucide-react';
import { Badge, Button, Callout, Card, Field, Segmented } from '../../design/ui.jsx';
import SeverityDial from '../../design/SeverityDial.jsx';
import VoiceButton from '../../design/VoiceButton.jsx';
import { Visual } from '../../design/illustrations.jsx';
import { suggestCategory } from '../../shared/ai/classify.js';
import { CATEGORIES, SEVERITY, categoryOf } from '../../shared/domain.js';
import { enqueue, flushOutbox } from '../../shared/offline/store.js';
import { usePrefs } from '../../shared/prefs.jsx';
import { navigate } from '../../shared/router.js';
import { PageHead } from '../components/parts.jsx';

const MapView = lazy(() => import('../../shared/map/MapView.jsx'));
const STEPS = ['What', 'Where', 'Check & send'];

export default function ReportFlow({ region }) {
  const { resolvedTheme } = usePrefs();
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('unknown');
  const [method, setMethod] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lon, accuracy }
  const [place, setPlace] = useState('');
  const [description, setDescription] = useState('');
  const [when, setWhen] = useState('now');
  const [observedAt, setObservedAt] = useState('');
  const [gps, setGps] = useState({ state: 'idle' });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [sending, setSending] = useState(false);
  const [suggestion, setSuggestion] = useState(null);

  function heard(text) {
    setDescription((d) => (d ? `${d} ${text}` : text));
    const s = suggestCategory(text);
    setSuggestion(s);
    if (s && !category) { setCategory(s.category); setErrors({}); }
  }

  function locate() {
    setMethod('gps');
    if (!navigator.geolocation) { setGps({ state: 'error', message: 'This device does not support location. Pick a point on the map instead.' }); return; }
    setGps({ state: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }); setGps({ state: 'ok' }); setErrors({}); },
      (e) => setGps({ state: 'error', message: e.code === 1 ? 'Location permission was declined. You can pick the spot on the map or type a place name.' : 'Your location could not be found. Try the map or type a place name.' }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  function next() {
    const e = {};
    if (step === 0 && !category) e.category = 'Choose what you are seeing.';
    if (step === 1) {
      if (!method) e.location = 'Choose how to share the location.';
      else if ((method === 'gps' || method === 'map') && !coords) e.location = method === 'gps' ? 'Waiting for your location — or choose another option.' : 'Tap the map to drop a pin where you saw it.';
      else if (method === 'place' && place.trim().length < 3) e.location = 'Type a nearby village, road, bridge or landmark.';
    }
    if (step === 2 && when === 'earlier' && !observedAt) e.when = 'Choose when you saw it.';
    setErrors(e);
    if (Object.keys(e).length) return false;
    return true;
  }

  async function send() {
    if (!next()) return;
    setSending(true);
    const body = {
      category, description: description.trim(), reporter_severity: severity,
      location_name: method === 'area' ? `${region.label}, ${region.region}` : place.trim() || null,
      location_precision: method === 'gps' ? 'gps' : method === 'map' ? 'map_pin' : method === 'place' ? 'manual' : 'area_label',
      location_source: method === 'gps' ? 'gps' : method === 'map' ? 'map_pin' : method === 'place' ? 'manual' : 'unknown',
      latitude: coords && (method === 'gps' || method === 'map') ? Number(coords.lat.toFixed(6)) : null,
      longitude: coords && (method === 'gps' || method === 'map') ? Number(coords.lon.toFixed(6)) : null,
      location_accuracy_meters: method === 'gps' ? coords?.accuracy ?? null : null,
      district: region.label, state_or_region: region.region, country_code: region.country,
      observed_at: when === 'earlier' && observedAt ? new Date(observedAt).toISOString() : new Date().toISOString(),
    };
    if (!body.location_name && body.latitude != null) body.location_name = `Pinned near ${region.label}`;
    const item = enqueue(body, { category, location_name: body.location_name });
    const { sent } = await flushOutbox();
    const received = sent.find((r) => r);
    setResult(received ? { state: 'received', report: received } : { state: 'queued', key: item.key });
    setSending(false);
  }

  if (result) return <Success result={result} />;
  const c = categoryOf(category);

  return <div className="stack gap-6" style={{ maxWidth: 860 }}>
    <PageHead eyebrow="New report" title={['What are you seeing?', 'Where is it?', 'Check and send'][step]}>
      {['Pick the closest match. You can add details later.', 'An accurate location helps reviewers confirm the report quickly.', 'Reports are reviewed by authorities. They are not rescue requests.'][step]}
    </PageHead>
    <ol className="steps" aria-label="Progress">{STEPS.map((s, i) => <li key={s} className="step" data-state={i < step ? 'done' : i === step ? 'current' : 'todo'} aria-current={i === step ? 'step' : undefined}>{i + 1}. {s}</li>)}</ol>

    {step === 0 && <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack gap-5">
      <legend className="sr-only">Incident type</legend>
      <div className="voice-card">
        <VoiceButton onText={heard} label="Tap and say what you see" size="lg" />
        {description && step === 0 && <p className="t-sm">“{description}”</p>}
        {suggestion && <span className="ai-chip"><Sparkles aria-hidden="true" />Suggested: <strong>{categoryOf(suggestion.category).label}</strong> · heard “{suggestion.matched.join('”, “')}” — change it below if wrong</span>}
      </div>
      <div className="choice-grid">{CATEGORIES.map((item) => <label key={item.value} className="choice choice-visual">
        <input type="radio" name="category" value={item.value} checked={category === item.value} onChange={() => { setCategory(item.value); setErrors({}); }} />
        <Visual scene={item.value} photo={`categories/${item.value}.jpg`} className="choice-art" alt="" />
        <span className="stack gap-1" style={{ padding: '0 var(--s-3) var(--s-3)' }}><span className="choice-label row gap-2"><item.icon size={16} aria-hidden="true" />{item.label}</span><span className="t-xs t-muted">{item.hint}</span></span>
        <span className="choice-check" aria-hidden="true"><Check /></span>
      </label>)}</div>
      {errors.category && <span className="field-error" role="alert">{errors.category}</span>}
      <div className="stack gap-3">
        <span className="field-label">How serious does it look? <span className="t-muted" style={{ fontWeight: 400 }}>· optional</span></span>
        <SeverityDial value={severity} onChange={setSeverity} />
      </div>
    </fieldset>}

    {step === 1 && <div className="stack gap-5">
      <div className="loc-options" role="radiogroup" aria-label="How to share the location">
        {[
          { id: 'gps', icon: LocateFixed, title: 'Use my location', sub: 'Most accurate. Uses your phone’s GPS.', action: locate },
          { id: 'map', icon: MousePointerClick, title: 'Pick on the map', sub: 'Tap where you saw it.', action: () => { setMethod('map'); setCoords(null); } },
          { id: 'place', icon: PencilLine, title: 'Type a place', sub: 'Village, road, bridge or landmark.', action: () => { setMethod('place'); setCoords(null); } },
        ].map((o) => <button key={o.id} type="button" role="radio" aria-checked={method === o.id} className="choice" style={{ minHeight: 0 }} onClick={o.action}>
          <span className="choice-icon" style={method === o.id ? { background: 'var(--accent)', color: '#fff' } : undefined}><o.icon aria-hidden="true" /></span>
          <span className="stack gap-1"><span className="choice-label">{o.title}</span><span className="t-xs t-muted">{o.sub}</span></span>
        </button>)}
      </div>
      {method === 'gps' && <Card pad>
        {gps.state === 'locating' && <div className="row gap-3"><Crosshair className="spin" aria-hidden="true" /><span>Finding your location…</span></div>}
        {gps.state === 'ok' && coords && <div className="stack gap-3"><div className="row gap-2"><CheckCircle2 className="t-strong" style={{ color: 'var(--success-solid)' }} aria-hidden="true" /><span className="t-strong">Location captured</span><Badge tone={coords.accuracy <= 50 ? 'success' : 'advisory'}>± {coords.accuracy} m</Badge></div>
          <Suspense fallback={<div className="skeleton" style={{ height: 220 }} />}><MapView center={[coords.lat, coords.lon]} zoom={15} pin={[coords.lat, coords.lon]} height={220} theme={resolvedTheme} label="Your captured location" scrollWheelZoom={false} /></Suspense></div>}
        {gps.state === 'error' && <Callout tone="warning" title="Location not available">{gps.message}</Callout>}
      </Card>}
      {method === 'map' && <div className="stack gap-2">
        <Suspense fallback={<div className="skeleton" style={{ height: 360 }} />}><MapView center={region.center} zoom={region.zoom} pin={coords ? [coords.lat, coords.lon] : null} onMapClick={([lat, lon]) => { setCoords({ lat, lon }); setErrors({}); }} height={360} theme={resolvedTheme} label="Tap the map to place your report" /></Suspense>
        <span className="t-sm t-muted row gap-2"><MapPin size={16} aria-hidden="true" />{coords ? `Pin placed at ${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}. Tap again to move it.` : 'Tap or click the map to place a pin.'}</span>
      </div>}
      {(method === 'place' || method === 'gps' || method === 'map') && <Field label={method === 'place' ? 'Place name' : 'Nearby landmark'} optional={method !== 'place'} hint="Use a public place. Do not enter a private home address.">
        <input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="e.g. Karnaprayag bridge, NH-7" maxLength={200} />
      </Field>}
      <button type="button" className="back-link" onClick={() => { setMethod('area'); setCoords(null); setErrors({}); }} aria-pressed={method === 'area'}>
        {method === 'area' ? <Check size={16} aria-hidden="true" /> : null}Not sure exactly? Use “somewhere in {region.label}”
      </button>
      {errors.location && <span className="field-error" role="alert">{errors.location}</span>}
    </div>}

    {step === 2 && <div className="stack gap-5">
      <Field label="What else should reviewers know?" optional hint="Water depth, people affected, whether it is getting worse. Avoid names and phone numbers.">
        <textarea className="textarea" value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Water is knee-deep on the road and still rising." />
      </Field>
      <VoiceButton onText={(t) => setDescription((d) => (d ? `${d} ${t}` : t))} label="Or say it instead" />
      <div className="stack gap-2">
        <span className="field-label">When did you see it?</span>
        <Segmented label="When did you see it" value={when} onChange={setWhen} options={[{ value: 'now', label: 'Just now' }, { value: 'earlier', label: 'Earlier' }]} />
        {when === 'earlier' && <Field label="Date and time" error={errors.when}><input type="datetime-local" className="input" style={{ maxWidth: 280 }} value={observedAt} max={new Date().toISOString().slice(0, 16)} onChange={(e) => setObservedAt(e.target.value)} /></Field>}
      </div>
      <Card>
        <div className="card-body stack gap-4">
          <div className="row gap-3"><span className="avatar-icon tone-brand"><c.icon aria-hidden="true" /></span><div className="stack gap-1"><span className="t-eyebrow">Summary</span><span className="t-h4">{c.label}</span></div></div>
          <dl className="kv">
            <dt>Location</dt><dd>{method === 'area' ? `Somewhere in ${region.label}` : method === 'place' ? place : coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}${place ? ` · ${place}` : ''}` : '—'}</dd>
            <dt>How serious</dt><dd>{SEVERITY.find((s) => s.value === severity)?.label}</dd>
            <dt>Seen</dt><dd>{when === 'now' ? 'Just now' : observedAt ? new Date(observedAt).toLocaleString() : '—'}</dd>
            <dt>Photo</dt><dd className="t-muted">Photo upload is not available yet</dd>
          </dl>
        </div>
      </Card>
      <Callout tone="info" title="What happens next">Your report goes to the server and gets a reference number. Authority reviewers check it, then mark it verified or not. Sending does not alert rescue services — call 112 if anyone is in danger.</Callout>
    </div>}

    <div className="flow-footer">
      {step > 0 ? <Button icon={ArrowLeft} onClick={() => { setErrors({}); setStep(step - 1); }}>Back</Button> : <Button variant="ghost" onClick={() => navigate('')}>Cancel</Button>}
      {step < 2 ? <Button variant="primary" iconRight={ArrowRight} onClick={() => next() && setStep(step + 1)}>Continue</Button>
        : <Button variant="primary" icon={Send} loading={sending} onClick={send}>Send report</Button>}
    </div>
  </div>;
}

function Success({ result }) {
  const received = result.state === 'received';
  return <div className="stack gap-6" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', alignItems: 'center', paddingTop: 'var(--s-8)' }}>
    <span className="success-mark" style={received ? undefined : { background: 'var(--advisory-bg)', color: 'var(--advisory-text)', borderColor: 'var(--advisory-border)' }}>{received ? <CheckCircle2 aria-hidden="true" /> : <CloudOff aria-hidden="true" />}</span>
    <div className="stack gap-3" style={{ alignItems: 'center' }}>
      <h1 className="t-h1">{received ? 'Report received' : 'Saved — waiting to send'}</h1>
      <p className="t-secondary">{received ? 'The server stored your report. Reviewers will check it. This is not yet verification, and responders have not been notified.' : 'The server could not be reached. Your report is saved on this device and will send automatically when the connection returns. It is not received yet.'}</p>
    </div>
    {received && <div className="stack gap-2" style={{ alignItems: 'center' }}><span className="t-eyebrow">Reference number</span><span className="ref-code">{result.report.report_number}</span></div>}
    <div className="row-wrap gap-3" style={{ justifyContent: 'center' }}>
      {received ? <Button variant="primary" icon={Clock3} onClick={() => navigate(`reports/${result.report.id}`)}>Track this report</Button> : <Button variant="primary" icon={ListChecks} onClick={() => navigate('mine')}>See waiting reports</Button>}
      <Button onClick={() => navigate('')}>Back to home</Button>
    </div>
    {!received && <Callout tone="warning" icon={TriangleAlert}>If anyone is in danger, call 112 (India) or 100 (Nepal) now.</Callout>}
  </div>;
}
