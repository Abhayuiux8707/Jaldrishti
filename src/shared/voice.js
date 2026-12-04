import { useCallback, useEffect, useRef, useState } from 'react';

/* Voice uses the browser's own speech engines (Web Speech API). On Android Chrome, speech recognition is
   processed by the phone's speech service; read-aloud works offline with installed voices. */
const LOCALE = { en: 'en-IN', hi: 'hi-IN', as: 'as-IN', ne: 'ne-NP', bn: 'bn-IN' };
export const localeFor = (lang) => LOCALE[lang] ?? 'en-IN';

export function speak(text, lang = 'en', onEnd) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = localeFor(lang); u.rate = 0.98;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === u.lang) ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(u.lang.slice(0, 2)));
  if (voice) u.voice = voice;
  u.onend = () => onEnd?.(); u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
  return true;
}
export const stopSpeaking = () => window.speechSynthesis?.cancel();

export function useSpeaking() {
  const [speakingId, setSpeakingId] = useState(null);
  useEffect(() => () => stopSpeaking(), []);
  const toggle = useCallback((id, text, lang) => {
    if (speakingId === id) { stopSpeaking(); setSpeakingId(null); return; }
    setSpeakingId(id); speak(text, lang, () => setSpeakingId((s) => (s === id ? null : s)));
  }, [speakingId]);
  return [speakingId, toggle];
}

const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const canListen = Boolean(Recognition);

/** Speech-to-text with live interim text and a level meter for the listening animation. */
export function useListener({ lang = 'en', onFinal }) {
  const [state, setState] = useState('idle'); // idle | listening | error
  const [interim, setInterim] = useState('');
  const [level, setLevel] = useState(0);
  const rec = useRef(null); const audio = useRef(null);
  const stopMeter = () => { audio.current?.stream.getTracks().forEach((t) => t.stop()); audio.current?.ctx.close(); cancelAnimationFrame(audio.current?.raf); audio.current = null; setLevel(0); };

  const stop = useCallback(() => { rec.current?.stop(); }, []);
  const start = useCallback(async () => {
    if (!Recognition) { setState('error'); return; }
    const r = new Recognition(); rec.current = r;
    r.lang = localeFor(lang); r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => {
      let text = ''; let final = '';
      for (const res of e.results) { if (res.isFinal) final += res[0].transcript; else text += res[0].transcript; }
      setInterim(final || text);
      if (final) onFinal?.(final.trim());
    };
    r.onerror = (e) => { setState(e.error === 'no-speech' || e.error === 'aborted' ? 'idle' : 'error'); };
    r.onend = () => { setState((s) => (s === 'error' ? s : 'idle')); stopMeter(); };
    try {
      r.start(); setState('listening'); setInterim('');
      const stream = await navigator.mediaDevices?.getUserMedia({ audio: true });
      if (stream) {
        const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount); audio.current = { stream, ctx };
        const loop = () => { an.getByteTimeDomainData(buf); let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v - 128)); setLevel(Math.min(1, peak / 64)); audio.current && (audio.current.raf = requestAnimationFrame(loop)); };
        loop();
      }
    } catch { setState('error'); }
  }, [lang, onFinal]);
  useEffect(() => () => { rec.current?.abort(); stopMeter(); }, []);
  return { state, interim, level, start, stop, supported: canListen };
}
