import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ExternalLink, Pause, ShieldCheck, Users, Volume2 } from 'lucide-react';
import { Card, Field } from '../../design/ui.jsx';
import { Visual } from '../../design/illustrations.jsx';
import { CONTENT_STATUS, HAZARDS, KIT, OFFICIAL_LINKS } from '../content/guidance.js';
import { usePrefs } from '../../shared/prefs.jsx';
import { useSpeaking } from '../../shared/voice.js';
import { PageHead } from '../components/parts.jsx';

const KEY = 'jaldrishti.prepare.v2';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const PHASES = [{ value: 'before', label: 'Before', sub: 'Get ready' }, { value: 'during', label: 'During', sub: 'Stay safe' }, { value: 'after', label: 'After', sub: 'Recover' }];

function Ring({ value, total }) {
  const C = 2 * Math.PI * 26; const pct = total ? value / total : 0;
  return <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--border)" strokeWidth="7" />
    <circle cx="32" cy="32" r="26" fill="none" stroke={pct === 1 ? 'var(--success)' : 'var(--accent)'} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset 400ms var(--ease)' }} />
    <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--text)">{Math.round(pct * 100)}%</text></svg>;
}

export default function PreparePage() {
  const { language } = usePrefs();
  const [hazard, setHazard] = useState('flood');
  const [phase, setPhase] = useState('during');
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(load);
  const [speakingId, toggleSpeak] = useSpeaking();
  const track = useRef(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* optional */ } }, [saved]);
  useEffect(() => { setIndex(0); track.current?.scrollTo({ left: 0 }); }, [hazard, phase]);
  const kit = saved.kit ?? {}; const plan = saved.plan ?? {};
  const done = KIT.filter((k) => kit[k.id]).length;
  const h = HAZARDS.find((x) => x.id === hazard);
  const tips = h.phases[phase];

  const go = (i) => { const n = Math.max(0, Math.min(tips.length - 1, i)); setIndex(n); const el = track.current?.children[n]; el && track.current.scrollTo({ left: el.offsetLeft - track.current.offsetLeft, behavior: 'smooth' }); };
  const onScroll = () => { const el = track.current; if (!el) return; const w = el.children[0]?.offsetWidth ?? 1; setIndex(Math.round(el.scrollLeft / (w + 16))); };

  return <div className="stack gap-6" style={{ maxWidth: 980 }}>
    <PageHead eyebrow="Prepare" title="Stay ready">Pick a hazard, then swipe through what to do. Tap the speaker to hear it.</PageHead>

    <div className="hazard-picker" role="radiogroup" aria-label="Hazard">
      {HAZARDS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={hazard === x.id} className="hazard-card" onClick={() => setHazard(x.id)}>
        <Visual scene={x.scene} photo={`hazards/${x.id}.jpg`} className="hazard-art" alt="" />
        <span className="hazard-label"><x.icon aria-hidden="true" />{x.label}</span>
      </button>)}
    </div>

    <div className="phase-steps" role="tablist" aria-label="When">
      {PHASES.map((p, i) => <button key={p.value} type="button" role="tab" aria-selected={phase === p.value} className="phase-step" onClick={() => setPhase(p.value)}>
        <span className="phase-dot">{i + 1}</span><span className="stack"><strong>{p.label}</strong><span className="t-xs">{p.sub}</span></span>
      </button>)}
    </div>

    <section aria-label={`${h.label} — ${phase}`} className="stack gap-3">
      <div className="tip-track" ref={track} onScroll={onScroll}>
        {tips.map((tip, i) => { const id = `${hazard}-${phase}-${i}`; return <article key={id} className="tip-card" aria-roledescription="slide" aria-label={`${i + 1} of ${tips.length}`}>
          <Visual scene={tip.scene} photo={`prepare/${id}.jpg`} className="tip-art" alt="" />
          <div className="tip-body">
            <span className="tip-num">{i + 1}</span>
            <div className="stack gap-1 grow"><h3 className="tip-title">{tip.t}</h3><p className="t-sm t-secondary">{tip.d}</p></div>
            <button type="button" className={`icon-btn outlined ${speakingId === id ? 'is-speaking' : ''}`} aria-label={speakingId === id ? 'Stop reading' : `Read aloud: ${tip.t}`} onClick={() => toggleSpeak(id, `${tip.t}. ${tip.d}`, language)}>{speakingId === id ? <Pause aria-hidden="true" /> : <Volume2 aria-hidden="true" />}</button>
          </div>
        </article>; })}
      </div>
      <div className="row between">
        <div className="dots" aria-hidden="true">{tips.map((_, i) => <span key={i} className={i === index ? 'on' : ''} />)}</div>
        <div className="row gap-2"><button type="button" className="icon-btn outlined" aria-label="Previous tip" onClick={() => go(index - 1)} disabled={index === 0}><ChevronLeft aria-hidden="true" /></button><button type="button" className="icon-btn outlined" aria-label="Next tip" onClick={() => go(index + 1)} disabled={index >= tips.length - 1}><ChevronRight aria-hidden="true" /></button></div>
      </div>
      <p className="t-xs t-muted">{CONTENT_STATUS}. Always follow local authorities.</p>
    </section>

    <Card>
      <div className="card-header"><div className="row gap-4"><Ring value={done} total={KIT.length} /><div className="stack gap-1"><h2 className="card-title">Emergency kit</h2><span className="t-sm t-muted">{done === KIT.length ? 'All packed — well done.' : `Tap what you have packed · ${done} of ${KIT.length}`}</span></div></div>{done === KIT.length && <ShieldCheck className="t-success" aria-hidden="true" />}</div>
      <div className="card-body"><div className="kit-grid">
        {KIT.map((k) => { const on = Boolean(kit[k.id]); return <button key={k.id} type="button" className="kit-item" aria-pressed={on} onClick={() => { navigator.vibrate?.(10); setSaved((s) => ({ ...s, kit: { ...kit, [k.id]: !on } })); }}>
          <span className="kit-icon">{on ? <Check aria-hidden="true" /> : <k.icon aria-hidden="true" />}</span><span>{k.label}</span>
        </button>; })}
      </div></div>
    </Card>

    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))' }}>
      <Card>
        <div className="card-header"><div className="stack gap-1"><h2 className="card-title row gap-2"><Users size={18} aria-hidden="true" />Family plan</h2><span className="t-sm t-muted">Stays on this phone only.</span></div></div>
        <div className="card-body stack gap-4">
          {[['meeting', 'Meeting place', 'e.g. Government school on the hill'], ['contact', 'Out-of-area contact', 'Name and number of a relative elsewhere'], ['route', 'Route to higher ground', 'e.g. Temple road, avoid the river path'], ['needs', 'Special needs', 'Medicines, mobility, infants, pets']].map(([id, label, ph]) => <Field key={id} label={label}>
            <input className="input" value={plan[id] ?? ''} placeholder={ph} onChange={(e) => setSaved((s) => ({ ...s, plan: { ...plan, [id]: e.target.value } }))} />
          </Field>)}
        </div>
      </Card>
      <Card pad><div className="stack gap-3"><h2 className="card-title">Official sources</h2>
        {OFFICIAL_LINKS.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="row between t-sm" style={{ textDecoration: 'none', minHeight: 40 }}>{l.label}<ExternalLink size={15} aria-hidden="true" /></a>)}
      </div></Card>
    </div>
  </div>;
}
