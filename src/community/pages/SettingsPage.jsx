import React from 'react';
import { Lock, Monitor, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { Button, Callout, Card, Field, Segmented, Select } from '../../design/ui.jsx';
import { REGIONS } from '../../shared/domain.js';
import { LANGUAGES, usePrefs } from '../../shared/prefs.jsx';
import { clearLocalReports } from '../../shared/offline/store.js';
import { navigate } from '../../shared/router.js';
import { PageHead } from '../components/parts.jsx';

export default function SettingsPage() {
  const prefs = usePrefs();
  return <div className="stack gap-5" style={{ maxWidth: 720 }}>
    <PageHead eyebrow="Settings" title="Preferences" />
    <Card><div className="card-body stack gap-5">
      <Field label="Your area" hint="Used for the home screen, map and forecasts. Not your GPS location.">
        <Select value={prefs.region} onChange={(e) => prefs.set({ region: e.target.value })} options={REGIONS.map((r) => ({ value: r.value, label: `${r.label} · ${r.region}` }))} />
      </Field>
      <div className="stack gap-2"><span className="field-label">Appearance</span>
        <Segmented label="Appearance" value={prefs.theme} onChange={(v) => prefs.set({ theme: v })} options={[{ value: 'light', label: 'Light', icon: Sun }, { value: 'dark', label: 'Dark', icon: Moon }, { value: 'system', label: 'System', icon: Monitor }]} /></div>
      <div className="stack gap-2"><span className="field-label">Text size</span>
        <Segmented label="Text size" value={prefs.textSize} onChange={(v) => prefs.set({ textSize: v })} options={[{ value: 'small', label: 'Small' }, { value: 'standard', label: 'Standard' }, { value: 'large', label: 'Large' }]} /></div>
      <Field label="Language" hint={prefs.language === 'en' ? undefined : 'Translations are being reviewed. The app is shown in English until they are approved.'}>
        <Select value={prefs.language} onChange={(e) => prefs.set({ language: e.target.value })} options={LANGUAGES} />
      </Field>
    </div></Card>
    <Card><div className="card-body stack gap-4">
      <h2 className="card-title row gap-2"><ShieldCheck size={18} aria-hidden="true" />Privacy</h2>
      <ul className="stack gap-2 t-sm t-secondary" style={{ paddingLeft: '1.1rem' }}>
        <li>No account is needed. Reports are anonymous.</li>
        <li>Your location is only shared if you choose it in a report.</li>
        <li>The public map rounds report locations to about 100 m.</li>
        <li>Your report list, kit checklist and family plan are stored on this device only.</li>
      </ul>
      <Button variant="ghost" icon={Trash2} onClick={() => { if (window.confirm('Remove your report list and unsent reports from this device? Reports already received stay on the server.')) clearLocalReports(); }}>Clear my reports from this device</Button>
    </div></Card>
    <Callout tone="neutral" icon={Lock}>Work for a disaster-management authority? <button type="button" className="back-link" style={{ display: 'inline', minHeight: 0, color: 'var(--accent-text)' }} onClick={() => navigate('ops')}>Open the authority console</button></Callout>
  </div>;
}
