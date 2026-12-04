import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CloudRain, Database, Send, Sparkles } from 'lucide-react';
import { Callout } from '../../design/ui.jsx';
import { HAZARDS, EMERGENCY_NUMBERS, FAQ } from '../content/guidance.js';
import { useReportsStore } from '../../shared/offline/store.js';
import { VERIFICATION } from '../../shared/domain.js';
import { navigate } from '../../shared/router.js';
import { PageHead, rainSummary, useRain } from '../components/parts.jsx';

/* Retrieval-only assistant: answers are assembled from the guidance library and live server data, each with its
   source. No generative model is used, so nothing is invented — unmatched questions get an honest fallback. */
const SUGGESTIONS = ['Will it rain heavily today?', 'What should I do in a flash flood?', 'Signs of a landslide', 'What is the status of my report?', 'Is my area safe?', 'Emergency numbers'];
const phaseWords = { before: /prepare|before|ready|kit|plan/, after: /after|return|clean|back home/ };

function answer(question, { rain, region, mine }) {
  const q = question.toLowerCase();
  if (/\bsafe\b|all clear|danger/.test(q)) return { text: `I can’t tell you whether ${region.label} is safe. JALDRISHTI is not connected to official warning feeds yet, and missing data never means safe. Follow local authorities and official channels. If anyone is in danger, call 112 (India) or 100 (Nepal).`, sources: [{ icon: Database, label: 'System status' }] };
  if (/rain|weather|forecast|downpour/.test(q)) {
    if (rain.status !== 'ready') return { text: `No rain forecast is loaded for ${region.label} right now, so I can’t say. That does not mean it will be dry.`, sources: [{ icon: Database, label: 'Forecast store' }] };
    const s = rainSummary(rain.points);
    return { text: `${s.band.label} in ${region.label}: about ${s.total} mm over the next 24 hours, with the wettest hour around ${new Date(s.peak.observation_time.endsWith('Z') || s.peak.observation_time.includes('+') ? s.peak.observation_time : `${s.peak.observation_time}Z`).toLocaleTimeString([], { hour: 'numeric' })} (${s.peak.value} mm). This is a weather-model forecast, not an official warning.`, sources: [{ icon: CloudRain, label: rain.source ?? 'Model forecast' }] };
  }
  if (/my report|status|reference|jdr-/.test(q)) {
    if (!mine.length) return { text: 'You haven’t sent any reports from this device yet. You can start one from the Report button.', sources: [{ icon: Database, label: 'This device' }], action: { label: 'Report what you see', to: 'report' } };
    const m = mine[0]; const v = VERIFICATION[m.verification_state] ?? VERIFICATION.unverified;
    return { text: `Your latest report ${m.report_number} is “${v.label}”. ${v.help} You have ${mine.length} report${mine.length > 1 ? 's' : ''} on this device.`, sources: [{ icon: Database, label: 'JALDRISHTI server · last checked status' }], action: { label: 'Open My reports', to: 'mine' } };
  }
  if (/number|call|helpline|emergency|112|police/.test(q)) return { text: EMERGENCY_NUMBERS.map((n) => `${n.number} — ${n.label} (${n.where})`).join('\n'), list: true, sources: [{ icon: BookOpen, label: 'Help · publicly listed numbers' }] };
  const hazard = /landslide|slope|rockfall|debris|mud/.test(q) ? 'landslide' : /flash/.test(q) ? 'flash-flood' : /flood|water|river|stream/.test(q) ? 'flood' : /rain/.test(q) ? 'heavy-rain' : null;
  if (hazard) {
    const h = HAZARDS.find((x) => x.id === hazard);
    const phase = /sign|warning|before|prepare|kit|plan/.test(q) ? 'before' : phaseWords.after.test(q) ? 'after' : 'during';
    return { text: `${h.label} — ${phase}:`, bullets: h.phases[phase], sources: [{ icon: BookOpen, label: `Prepare › ${h.label} › ${phase}` }], action: { label: 'Open full guide', to: 'prepare' } };
  }
  const faq = FAQ.find((f) => f.q.toLowerCase().split(/\W+/).filter((w) => w.length > 4).some((w) => q.includes(w)));
  if (faq) return { text: faq.a, sources: [{ icon: BookOpen, label: `Help › ${faq.q}` }] };
  return { text: 'I can only answer from JALDRISHTI’s safety guidance and live data, and I didn’t find a match. Try asking about rain, floods, landslides, your report, or emergency numbers.', sources: [] };
}

export default function AssistantPage({ region }) {
  const rain = useRain(region);
  const { mine } = useReportsStore();
  const [messages, setMessages] = useState([{ role: 'bot', text: `Ask about rain in ${region.label}, what to do in a flood or landslide, or your report’s status.`, sources: [] }]);
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages]);

  function ask(text) {
    const q = text.trim(); if (!q) return;
    setMessages((m) => [...m, { role: 'user', text: q }, { role: 'bot', ...answer(q, { rain, region, mine }) }]);
    setDraft('');
  }

  return <div className="stack gap-5" style={{ maxWidth: 760 }}>
    <PageHead eyebrow="Assistant" title="Ask JALDRISHTI" />
    <Callout tone="brand" icon={Sparkles}>Answers come only from JALDRISHTI’s safety guide and live data, with the source shown. It cannot see your surroundings or issue instructions — follow local authorities.</Callout>
    <div className="chip-row">{SUGGESTIONS.map((s) => <button type="button" key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>
    <div className="chat-log" role="log" aria-live="polite">
      {messages.map((m, i) => m.role === 'user' ? <div key={i} className="bubble bubble-user">{m.text}</div> : <div key={i} className="bubble bubble-bot stack gap-2">
        <div style={{ whiteSpace: m.list ? 'pre-line' : undefined }}>{m.text}</div>
        {m.bullets && <ul>{m.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
        {(m.sources?.length > 0 || m.action) && <div className="row-wrap gap-2" style={{ marginTop: 4 }}>
          {m.sources?.map((s) => <span key={s.label} className="source-chip"><s.icon aria-hidden="true" />{s.label}</span>)}
          {m.action && <button type="button" className="btn btn-sm btn-soft" onClick={() => navigate(m.action.to)}>{m.action.label}</button>}
        </div>}
      </div>)}
      <div ref={endRef} />
    </div>
    <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
      <label htmlFor="ask" className="sr-only">Your question</label>
      <input id="ask" className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question…" autoComplete="off" />
      <button type="submit" className="btn btn-primary" aria-label="Send question"><Send aria-hidden="true" /></button>
    </form>
  </div>;
}
