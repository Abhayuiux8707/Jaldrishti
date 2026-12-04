import React, { useState } from 'react';
import { LogoMark } from '../../design/Logo.jsx';
import { ArrowRight, Eye, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Button, Card, Field, Select } from '../../design/ui.jsx';
import { REGIONS } from '../../shared/domain.js';
import { LANGUAGES, usePrefs } from '../../shared/prefs.jsx';

export default function Onboarding() {
  const prefs = usePrefs();
  const [step, setStep] = useState(0);
  return <div className="onboard">
    <Card className="onboard-card">
      <div className="row gap-3"><LogoMark size={38} variant="community" /><span className="t-strong" style={{ fontSize: '1.1rem' }}>JALDRISHTI</span></div>
      {step === 0 && <>
        <div className="stack gap-3"><h1 className="t-h1">See what’s happening. Share what you see.</h1><p className="t-secondary">Community flood and landslide reporting for Uttarakhand, Assam and Nepal, reviewed by disaster-management authorities.</p></div>
        <ul className="stack gap-4" style={{ listStyle: 'none', padding: 0 }}>
          {[[Users, 'Report hazards in three quick steps', 'Even without signal — reports send when you reconnect.'], [Eye, 'Follow every report', 'See when an authority reviews it and what action is taken.'], [ShieldCheck, 'Honest by design', 'Unconfirmed reports and missing data are always labelled as such.']].map(([Icon, t, s]) => <li key={t} className="row gap-3" style={{ alignItems: 'flex-start' }}>
            <span className="avatar-icon tone-brand"><Icon aria-hidden="true" /></span><div className="stack gap-1"><span className="t-strong">{t}</span><span className="t-sm t-muted">{s}</span></div></li>)}
        </ul>
        <Button variant="primary" size="lg" block iconRight={ArrowRight} onClick={() => setStep(1)}>Get started</Button>
      </>}
      {step === 1 && <>
        <div className="stack gap-2"><h1 className="t-h2">Choose your area</h1><p className="t-secondary">You can change this any time in Settings.</p></div>
        <div className="stack gap-3" role="radiogroup" aria-label="Area">
          {REGIONS.map((r) => <button key={r.value} type="button" role="radio" aria-checked={prefs.region === r.value} className="choice" style={{ minHeight: 0, flexDirection: 'row', alignItems: 'center' }} onClick={() => prefs.set({ region: r.value })}>
            <span className="choice-icon" style={prefs.region === r.value ? { background: 'var(--accent)', color: '#fff' } : undefined}><MapPin aria-hidden="true" /></span>
            <span className="stack"><span className="choice-label">{r.label}</span><span className="t-xs t-muted">{r.region}</span></span>
          </button>)}
        </div>
        <Field label="Language" hint={prefs.language === 'en' ? undefined : 'Translations are under review; English is shown for now.'}><Select value={prefs.language} onChange={(e) => prefs.set({ language: e.target.value })} options={LANGUAGES} /></Field>
        <Button variant="primary" size="lg" block iconRight={ArrowRight} onClick={() => setStep(2)}>Continue</Button>
      </>}
      {step === 2 && <>
        <div className="stack gap-2"><h1 className="t-h2">Your privacy</h1></div>
        <ul className="stack gap-3 t-secondary" style={{ paddingLeft: '1.1rem' }}>
          <li>No account or phone number is needed to report.</li>
          <li>Location is shared only when you choose it in a report. Your phone will ask permission first.</li>
          <li>The public map shows approximate locations, never who sent a report.</li>
          <li>JALDRISHTI does not replace emergency services. Call 112 (India) or 100 (Nepal) if anyone is in danger.</li>
        </ul>
        <Button variant="primary" size="lg" block onClick={() => prefs.set({ onboarded: true })}>I understand — continue</Button>
      </>}
      <div className="row gap-2" style={{ justifyContent: 'center' }} aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 8, background: i === step ? 'var(--accent)' : 'var(--border)', transition: 'width 200ms' }} />)}</div>
    </Card>
  </div>;
}
