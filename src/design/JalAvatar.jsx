import React from 'react';

/* "Jal", the assistant's face: a calm water drop that matches the logo.
   States: idle (floats, blinks) · listening (eyes open wide, leans in, reacts to voice level) · speaking (mouth moves).
   Pure SVG + CSS, so it works offline and respects reduced motion. */
export default function JalAvatar({ state = 'idle', level = 0, size = 150 }) {
  return <svg className={`jal jal-${state}`} viewBox="0 0 160 170" width={size} height={size * 170 / 160} aria-hidden="true" style={{ '--lvl': level }}>
    <defs>
      <linearGradient id="jal-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#7fe0f7" />
        <stop offset="0.55" stopColor="#1c9cc4" />
        <stop offset="1" stopColor="#0b4f6c" />
      </linearGradient>
      <radialGradient id="jal-glow" cx="0.5" cy="0.6" r="0.5"><stop offset="0" stopColor="#5fd0ee" stopOpacity=".45" /><stop offset="1" stopColor="#5fd0ee" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse className="jal-shadow" cx="80" cy="162" rx="34" ry="5" fill="#0b3a52" opacity=".18" />
    <g className="jal-float">
      <circle cx="80" cy="104" r="70" fill="url(#jal-glow)" />
      <g className="jal-lean">
        {/* body */}
        <path d="M80 10 C80 10 30 66 30 102 a50 50 0 0 0 100 0 C130 66 80 10 80 10Z" fill="url(#jal-body)" />
        <path d="M80 10 C80 10 30 66 30 102 a50 50 0 0 0 100 0 C130 66 80 10 80 10Z" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
        <path d="M52 78 C58 62 68 48 74 40" stroke="#fff" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" fill="none" />
        <circle cx="48" cy="92" r="4" fill="#fff" opacity=".6" />
        {/* cheeks */}
        <ellipse cx="54" cy="122" rx="8" ry="5" fill="#ff8fa3" opacity=".35" />
        <ellipse cx="106" cy="122" rx="8" ry="5" fill="#ff8fa3" opacity=".35" />
        {/* eyes */}
        <g className="jal-eyes">
          <g className="jal-eye"><ellipse cx="64" cy="106" rx="9" ry="11" fill="#fff" /><circle className="jal-pupil" cx="65" cy="108" r="5.5" fill="#0d2230" /><circle cx="67" cy="105" r="1.8" fill="#fff" /></g>
          <g className="jal-eye"><ellipse cx="96" cy="106" rx="9" ry="11" fill="#fff" /><circle className="jal-pupil" cx="97" cy="108" r="5.5" fill="#0d2230" /><circle cx="99" cy="105" r="1.8" fill="#fff" /></g>
        </g>
        {/* mouth: smile at rest, open oval when talking or listening */}
        <path className="jal-smile" d="M70 128 Q80 137 90 128" stroke="#0d2230" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <ellipse className="jal-mouth" cx="80" cy="131" rx="7" ry="5" fill="#0d2230" />
      </g>
    </g>
    {/* sound waves while speaking */}
    <g className="jal-waves" stroke="#1c9cc4" strokeWidth="3" strokeLinecap="round" fill="none">
      <path d="M140 92 q8 12 0 24" /><path d="M148 84 q14 20 0 40" />
      <path d="M20 92 q-8 12 0 24" /><path d="M12 84 q-14 20 0 40" />
    </g>
  </svg>;
}
