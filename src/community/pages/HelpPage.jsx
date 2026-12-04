import React, { useState } from 'react';
import { ChevronDown, Phone, ShieldCheck } from 'lucide-react';
import { Callout, Card } from '../../design/ui.jsx';
import { EMERGENCY_NUMBERS, FAQ } from '../content/guidance.js';
import { PageHead } from '../components/parts.jsx';

export default function HelpPage() {
  const [open, setOpen] = useState(0);
  return <div className="stack gap-6" style={{ maxWidth: 820 }}>
    <PageHead eyebrow="Help" title="Get help">If someone is in danger, call emergency services first.</PageHead>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))' }}>
      {EMERGENCY_NUMBERS.map((n) => <a key={n.number} href={`tel:${n.number}`} className={`card card-link ${n.primary ? 'tone-critical' : ''}`} style={{ textDecoration: 'none', padding: 'var(--s-5)', ...(n.primary ? { borderColor: 'var(--critical-border)', background: 'var(--critical-bg)' } : {}) }}>
        <div className="row between"><span className="t-display t-num" style={{ color: n.primary ? 'var(--critical-text)' : 'var(--text)', fontSize: '2.25rem' }}>{n.number}</span><span className="icon-btn outlined" aria-hidden="true"><Phone /></span></div>
        <div className="stack gap-1" style={{ marginTop: 'var(--s-2)' }}><span className="t-strong" style={{ color: 'var(--text)' }}>{n.label}</span><span className="t-xs t-muted">{n.where}</span></div>
      </a>)}
    </div>
    <Callout tone="neutral" icon={ShieldCheck}>These are publicly listed national numbers. Local control-room numbers vary by district — confirm them with your district administration.</Callout>
    <section className="stack gap-3" aria-labelledby="faq-title">
      <h2 id="faq-title" className="t-h3">Questions</h2>
      <Card>{FAQ.map((f, i) => <div key={f.q} style={{ borderBottom: i < FAQ.length - 1 ? '1px solid var(--border-subtle)' : 0 }}>
        <h3><button type="button" className="list-item" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? -1 : i)} style={{ padding: 'var(--s-4) var(--s-5)', borderBottom: 0, fontWeight: 600 }}>
          <span className="grow">{f.q}</span><ChevronDown size={18} aria-hidden="true" style={{ transform: open === i ? 'rotate(180deg)' : 'none', transition: 'transform 160ms' }} />
        </button></h3>
        {open === i && <p id={`faq-${i}`} className="t-secondary" style={{ padding: '0 var(--s-5) var(--s-5)' }}>{f.a}</p>}
      </div>)}</Card>
    </section>
  </div>;
}
