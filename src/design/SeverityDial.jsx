import React, { useRef } from 'react';

/* Severity gauge: a half-dial from calm green to red. Tap or drag along the arc, or use arrow keys.
   It records the reporter's impression only — reviewers make the assessment. */
const LEVELS = [
  { value: 'low', label: 'Minor', desc: 'Inconvenient. No one is at risk.', color: '#2fa36b', angle: -60 },
  { value: 'moderate', label: 'Serious', desc: 'Damage to roads or homes is likely.', color: '#f08c00', angle: 0 },
  { value: 'high', label: 'Dangerous', desc: 'Lives could be at risk right now.', color: '#e5484d', angle: 60 },
];

export default function SeverityDial({ value, onChange }) {
  const ref = useRef(null);
  const idx = LEVELS.findIndex((l) => l.value === value);
  const current = LEVELS[idx];
  const angle = current ? current.angle : -90;
  function pick(e) {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2); const y = (r.top + r.height * 0.86) - e.clientY;
    const deg = (Math.atan2(x, Math.max(1, y)) * 180) / Math.PI;
    const next = deg < -30 ? LEVELS[0] : deg > 30 ? LEVELS[2] : LEVELS[1];
    if (next.value !== value) { navigator.vibrate?.(12); onChange(next.value); }
  }
  function onKey(e) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return; e.preventDefault(); onChange(LEVELS[Math.max(0, Math.min(2, (idx < 0 ? (d > 0 ? -1 : 3) : idx) + d))].value);
  }
  const arc = (a0, a1, r) => { const p = (a) => [100 + r * Math.sin((a * Math.PI) / 180), 100 - r * Math.cos((a * Math.PI) / 180)]; const [x0, y0] = p(a0); const [x1, y1] = p(a1); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
  return <div className="sev">
    <div className="sev-dial" ref={ref} role="slider" tabIndex={0} aria-label="How serious does it look" aria-valuemin={1} aria-valuemax={3} aria-valuenow={idx >= 0 ? idx + 1 : undefined} aria-valuetext={current ? `${current.label}: ${current.desc}` : 'Not set'}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }} onPointerMove={(e) => e.buttons && pick(e)} onKeyDown={onKey}>
      <svg viewBox="0 0 200 116" aria-hidden="true">
        <defs><linearGradient id="sevg" x1="0" x2="1"><stop offset="0" stopColor="#2fa36b" /><stop offset=".5" stopColor="#f5b300" /><stop offset="1" stopColor="#e5484d" /></linearGradient></defs>
        <path d={arc(-90, 90, 80)} stroke="var(--border)" strokeWidth="22" fill="none" strokeLinecap="round" />
        <path d={arc(-90, 90, 80)} stroke="url(#sevg)" strokeWidth="22" fill="none" strokeLinecap="round" opacity={current ? 1 : 0.45} />
        {[-30, 30].map((a) => <path key={a} d={arc(a - 0.6, a + 0.6, 80)} stroke="var(--surface)" strokeWidth="24" fill="none" />)}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '100px 100px', transition: 'transform 420ms cubic-bezier(.34,1.56,.64,1)' }}>
          <path d="M100 32 L106 100 L94 100Z" fill="var(--text)" /><circle cx="100" cy="100" r="10" fill="var(--text)" /><circle cx="100" cy="100" r="4" fill="var(--surface)" />
        </g>
      </svg>
      <div className="sev-readout" style={{ color: current?.color ?? 'var(--text-muted)' }}>{current ? current.label : 'Tap the dial'}</div>
    </div>
    <div className="sev-options" role="radiogroup" aria-label="Severity">
      {LEVELS.map((l) => <button key={l.value} type="button" role="radio" aria-checked={value === l.value} className="sev-opt" style={{ '--c': l.color }} onClick={() => { navigator.vibrate?.(12); onChange(l.value); }}>
        <span className="sev-swatch" /><span className="stack"><strong>{l.label}</strong><span className="t-xs t-muted">{l.desc}</span></span>
      </button>)}
      <button type="button" role="radio" aria-checked={value === 'unknown'} className="sev-opt" style={{ '--c': '#8a97a3' }} onClick={() => onChange('unknown')}><span className="sev-swatch" /><span className="stack"><strong>Not sure</strong><span className="t-xs t-muted">That’s fine — reviewers will assess.</span></span></button>
    </div>
  </div>;
}
