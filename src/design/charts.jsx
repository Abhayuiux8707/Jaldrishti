import React, { useState } from 'react';

/** Vertical bar series with hover/focus tooltips and an accessible data table fallback. */
export function BarChart({ data, height = 160, formatLabel = (d) => d.label, formatValue = (v) => v, unit = '', labelEvery = 1, caption, highlightIndex }) {
  const [active, setActive] = useState(null);
  const width = 600;
  const pad = { top: 12, right: 4, bottom: 24, left: 32 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = niceCeil(max);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const step = innerW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(28, step * 0.62));
  const ticks = [0, niceMax / 2, niceMax];
  return <figure className="chart" onMouseLeave={() => setActive(null)}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={caption}>
      {ticks.map((t) => { const y = pad.top + innerH - (t / niceMax) * innerH; return <g key={t}><line className="chart-grid" x1={pad.left} x2={width - pad.right} y1={y} y2={y} /><text className="chart-axis" x={pad.left - 8} y={y + 4} textAnchor="end">{formatValue(t)}</text></g>; })}
      {data.map((d, i) => {
        const h = (d.value / niceMax) * innerH;
        const x = pad.left + i * step + (step - barW) / 2;
        const y = pad.top + innerH - h;
        return <g key={i} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} tabIndex={0} role="presentation">
          <rect x={pad.left + i * step} y={pad.top} width={step} height={innerH} fill="transparent" />
          <rect className="chart-bar" x={x} y={d.value > 0 ? y : pad.top + innerH - 1} width={barW} height={d.value > 0 ? Math.max(h, 2) : 1} rx={Math.min(4, barW / 3)} opacity={active == null || active === i ? (highlightIndex == null || highlightIndex === i ? 1 : 0.55) : 0.35} />
          {i % labelEvery === 0 && <text className="chart-axis" x={pad.left + i * step + step / 2} y={height - 6} textAnchor="middle">{formatLabel(d, i)}</text>}
        </g>;
      })}
    </svg>
    {active != null && <div className="chart-tip" style={{ left: `${((pad.left + active * step + step / 2) / width) * 100}%`, top: `${((pad.top + innerH - (data[active].value / niceMax) * innerH) / height) * 100}%` }}>
      <strong>{formatValue(data[active].value)}{unit}</strong> · {data[active].tip ?? formatLabel(data[active], active)}
    </div>}
    {caption && <figcaption className="sr-only">{caption}</figcaption>}
    <table className="sr-only"><tbody>{data.map((d, i) => <tr key={i}><th>{d.tip ?? formatLabel(d, i)}</th><td>{formatValue(d.value)}{unit}</td></tr>)}</tbody></table>
  </figure>;
}

function niceCeil(value) {
  if (value <= 1) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const n = value / magnitude;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * magnitude;
}

/** Proportional stacked bar with legend; segments carry tone classes so meaning never relies on colour alone. */
export function StackedBar({ segments, label }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  return <div className="stack gap-3">
    <div className="stackbar" role="img" aria-label={`${label}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
      {total ? segments.filter((s) => s.value).map((s) => <span key={s.label} className={`tone-${s.tone}`} style={{ flex: s.value }} title={`${s.label}: ${s.value}`} />) : null}
    </div>
    <div className="legend">{segments.map((s) => <span key={s.label} className={`legend-item tone-${s.tone}`}><span className="dot" aria-hidden="true" />{s.label} <strong className="t-num">{s.value}</strong></span>)}</div>
  </div>;
}

export function HBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <div className="stack gap-3">{rows.map((r) => <div className="hbar" key={r.label}>
    <span className="row gap-2 truncate">{r.icon && <r.icon size={16} aria-hidden="true" className="t-muted" />}<span className="truncate">{r.label}</span></span>
    <span className="hbar-track" aria-hidden="true"><span style={{ width: `${(r.value / max) * 100}%` }} /></span>
    <span className="t-num t-strong" style={{ textAlign: 'right' }}>{r.value}</span>
  </div>)}</div>;
}
