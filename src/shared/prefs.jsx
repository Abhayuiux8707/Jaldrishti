import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const defaults = { theme: 'system', textSize: 'standard', language: 'en', region: 'chamoli', onboarded: false };
const KEY = 'jaldrishti.prefs.v2';
const PrefsContext = createContext(null);

function load() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return defaults; }
}

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(load);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const fn = (e) => setSystemDark(e.matches);
    mq?.addEventListener('change', fn);
    return () => mq?.removeEventListener('change', fn);
  }, []);
  const resolvedTheme = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.textSize = prefs.textSize;
    document.documentElement.lang = prefs.language === 'en' ? 'en' : prefs.language;
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* preferences are optional */ }
  }, [prefs, resolvedTheme]);
  const value = useMemo(() => ({ ...prefs, resolvedTheme, set: (patch) => setPrefs((p) => ({ ...p, ...patch })) }), [prefs, resolvedTheme]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी · Hindi' },
  { value: 'as', label: 'অসমীয়া · Assamese' },
  { value: 'ne', label: 'नेपाली · Nepali' },
];
