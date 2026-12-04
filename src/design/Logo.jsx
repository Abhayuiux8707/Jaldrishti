import React from 'react';

/** JALDRISHTI mark: a protective shield holding a water drop, with an eye-shaped wave — "watching over water". */
export function LogoMark({ size = 36, variant = 'community', className }) {
  const id = `lg-${variant}`;
  const [a, b] = variant === 'ops' ? ['#2fb4d9', '#0b3a52'] : ['#20a6cf', '#0b5672'];
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id} x1="8" y1="2" x2="40" y2="46" gradientUnits="userSpaceOnUse"><stop stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
    </defs>
    <path d="M24 2.5 41.5 9v13.2c0 11.3-7.4 20.2-17.5 23.6C13.9 42.4 6.5 33.5 6.5 22.2V9L24 2.5Z" fill={`url(#${id})`} />
    <path d="M24 2.5 41.5 9v13.2c0 11.3-7.4 20.2-17.5 23.6" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="1.2" />
    <path d="M24 11.5c4.6 5.6 8.4 10.4 8.4 15.1a8.4 8.4 0 0 1-16.8 0c0-4.7 3.8-9.5 8.4-15.1Z" fill="#fff" />
    <path d="M17.6 27.4c2.2-2.2 4.3-3.2 6.4-3.2s4.2 1 6.4 3.2c-2.2 2.2-4.3 3.3-6.4 3.3s-4.2-1.1-6.4-3.3Z" fill={b} />
    <circle cx="24" cy="27.4" r="1.9" fill="#fff" />
  </svg>;
}

export function Wordmark({ sub, variant }) {
  return <span className="row gap-3" style={{ alignItems: 'center' }}>
    <LogoMark size={38} variant={variant} />
    <span><span className="brand-name">JALDRISHTI</span>{sub && <span className="brand-sub">{sub}</span>}</span>
  </span>;
}
