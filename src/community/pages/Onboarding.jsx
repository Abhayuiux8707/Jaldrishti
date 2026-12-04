import React, { useEffect, useRef, useState } from 'react';
import { LogoMark } from '../../design/Logo.jsx';
import { Visual } from '../../design/illustrations.jsx';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, CloudRain, Hospital, Lock, MapPin, Mic, PhoneCall, ShieldCheck, Smartphone, Truck, Users, WifiOff } from 'lucide-react';
import { Button, Field, Select } from '../../design/ui.jsx';
import { REGIONS } from '../../shared/domain.js';
import { LANGUAGES, usePrefs } from '../../shared/prefs.jsx';

/* A short story, not a feature list: why this matters → what you can do → who answers → being ready.
   Calm and factual. It never promises rescue or safety; it promises that a person will look. */

function PhoneSos() {
  return <div className="ob-phone" aria-hidden="true">
    <div className="ob-phone-notch" />
    <div className="ob-phone-sos"><span className="ob-ring" /><span className="ob-ring d2" />SOS</div>
    <div className="ob-phone-row"><span><Mic />Speak</span><span><WifiOff />Offline</span><span><MapPin />Location</span></div>
  </div>;
}

function Loop() {
  return <div className="ob-loop" aria-hidden="true">
    <svg className="ob-loop-path" viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M40 60 C90 0 120 0 150 60 S210 120 260 60" /><circle r="5" className="ob-pulse-dot"><animateMotion dur="2.6s" repeatCount="indefinite" path="M40 60 C90 0 120 0 150 60 S210 120 260 60" /></circle></svg>
    <span className="ob-node n1"><Smartphone /><em>You</em></span>
    <span className="ob-node n2"><Building2 /><em>Control room</em></span>
    <span className="ob-node n3"><Truck /><em>Response</em></span>
    <div className="ob-steps"><span className="s1"><CheckCircle2 />Received</span><span className="s2"><ShieldCheck />Verified</span><span className="s3"><Truck />Help on the way</span></div>
  </div>;
}

const STORY = [
  { key: 'why', eyebrow: 'Why JALDRISHTI', title: 'When water rises, minutes matter.', body: 'Flash floods and landslides can reach a village faster than the news. The first people to see them are the people who live there — people like you.', visual: () => <Visual className="ob-photo" photo="onboarding/1-why.jpg" scene="flash-flood" alt="" /> },
  { key: 'act', eyebrow: 'You can act', title: 'See it? Tell them in seconds.', body: 'One tap for SOS. Speak instead of typing. No signal? Your report waits on your phone and sends itself when you reconnect.', visual: PhoneSos },
  { key: 'loop', eyebrow: 'Someone answers', title: 'A real official looks at it.', body: 'Your report reaches the district control room within seconds. A person checks it and coordinates help — and you can follow every step on your phone.', visual: Loop },
  { key: 'ready', eyebrow: 'Before it happens', title: 'Be ready before the rain.', body: 'A rain clock for your area, the nearest hospital and shelter, and simple picture guides for your family.', visual: () => <div className="ob-ready"><Visual className="ob-photo" photo="onboarding/4-ready.jpg" scene="go-bag" alt="" /><span className="ob-chip c1"><CloudRain />Rain clock</span><span className="ob-chip c2"><Hospital />Nearest help</span><span className="ob-chip c3"><Users />Family plan</span></div> },
];

export default function Onboarding() {
  const prefs = usePrefs();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const total = STORY.length + 1;
  const go = (n) => { const next = Math.max(0, Math.min(total - 1, n)); setDir(next >= step ? 1 : -1); setStep(next); };
  const drag = useRef(null);

  useEffect(() => {
    const key = (e) => { if (e.target.closest?.('select, input')) return; if (e.key === 'ArrowRight') go(step + 1); if (e.key === 'ArrowLeft') go(step - 1); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });

  const onDown = (e) => { drag.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    if (!drag.current) return; const dx = e.clientX - drag.current.x; const dy = e.clientY - drag.current.y; drag.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(step + (dx < 0 ? 1 : -1));
  };
  const s = STORY[step];
  const setup = step === STORY.length;

  return <div className="onboard ob">
    <div className="ob-shell">
      <header className="ob-top">
        <span className="row gap-2"><LogoMark size={30} variant="community" /><span className="t-strong">JALDRISHTI</span></span>
        <div className="ob-bars" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} data-on={i <= step} />)}</div>
        {!setup ? <button type="button" className="ob-skip" onClick={() => go(STORY.length)}>Skip</button> : <span className="ob-skip" aria-hidden="true" />}
      </header>

      {!setup ? <section key={s.key} className="ob-slide" data-dir={dir} aria-roledescription="slide" aria-label={`${step + 1} of ${total}`} onPointerDown={onDown} onPointerUp={onUp}>
        <div className={`ob-visual v-${s.key}`}><s.visual /></div>
        <div className="ob-text">
          <span className="ob-eyebrow">{s.eyebrow}</span>
          <h1 className="ob-title">{s.title}</h1>
          <p className="ob-body">{s.body}</p>
        </div>
      </section>
        : <section key="setup" className="ob-slide ob-setup" data-dir={dir} aria-label="Set up">
          <div className="ob-text" style={{ paddingTop: 0 }}>
            <span className="ob-eyebrow">Last step</span>
            <h1 className="ob-title">Where do you live?</h1>
            <p className="ob-body">We use this for your rain clock, nearby help and the right emergency numbers. Change it any time.</p>
          </div>
          <div className="ob-areas" role="radiogroup" aria-label="Area">
            {REGIONS.map((r) => <button key={r.value} type="button" role="radio" aria-checked={prefs.region === r.value} className="ob-area" onClick={() => prefs.set({ region: r.value })}>
              <span className="ob-area-pin"><MapPin aria-hidden="true" /></span>
              <span className="stack grow"><span className="t-strong">{r.label}</span><span className="t-xs t-muted">{r.region}</span></span>
              <span className="ob-radio" aria-hidden="true" />
            </button>)}
          </div>
          <Field label="Language" hint={prefs.language === 'en' ? undefined : 'Translations are under review; English is shown for now.'}><Select value={prefs.language} onChange={(e) => prefs.set({ language: e.target.value })} options={LANGUAGES} /></Field>
          <ul className="ob-promises">
            <li><Lock aria-hidden="true" />No account or phone number needed.</li>
            <li><MapPin aria-hidden="true" />Location is shared only when you choose to.</li>
            <li><Users aria-hidden="true" />The public map never shows who sent a report.</li>
            <li className="warn"><PhoneCall aria-hidden="true" />In danger? Call 112 (India) or 100 (Nepal) first. JALDRISHTI does not replace them.</li>
          </ul>
        </section>}

      <footer className="ob-foot">
        {step > 0 && <Button variant="ghost" icon={ArrowLeft} onClick={() => go(step - 1)} aria-label="Back" />}
        {setup ? <Button variant="primary" size="lg" block onClick={() => prefs.set({ onboarded: true })}>Start using JALDRISHTI</Button>
          : <Button variant="primary" size="lg" block iconRight={ArrowRight} onClick={() => go(step + 1)}>{step === 0 ? 'Show me how' : 'Next'}</Button>}
      </footer>
    </div>
  </div>;
}
