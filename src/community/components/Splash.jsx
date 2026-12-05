import React, { useEffect, useState } from 'react';
import { LogoMark } from '../../design/Logo.jsx';

/* Launch screen: shown once each time the app is opened (per browser tab), for about 1.3 seconds.
   The app loads underneath, so the splash never adds waiting time. Skips its animation for reduced motion. */
const KEY = 'jaldrishti.splashShown';
const SHOW_MS = 1300;
const FADE_MS = 350;

export default function Splash() {
  const [phase, setPhase] = useState(() => { try { return sessionStorage.getItem(KEY) ? 'done' : 'show'; } catch { return 'show'; } });
  useEffect(() => {
    if (phase !== 'show') return undefined;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* optional */ }
    const a = setTimeout(() => setPhase('fade'), SHOW_MS);
    const b = setTimeout(() => setPhase('done'), SHOW_MS + FADE_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [phase]);
  if (phase === 'done') return null;
  return <div className={`splash${phase === 'fade' ? ' is-leaving' : ''}`} role="status" aria-label="JALDRISHTI is starting">
    <div className="splash-ripples" aria-hidden="true"><span /><span /><span /></div>
    <div className="splash-center">
      <div className="splash-logo"><LogoMark size={84} /></div>
      <span className="splash-name">JALDRISHTI</span>
      <span className="splash-tag">Community eyes on rising water</span>
    </div>
    <div className="splash-foot">
      <span className="splash-bar" aria-hidden="true"><span /></span>
      <span>Chamoli · Dhemaji · Sindhupalchok</span>
    </div>
  </div>;
}
