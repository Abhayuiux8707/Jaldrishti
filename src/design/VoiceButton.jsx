import React from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { useListener } from '../shared/voice.js';
import { usePrefs } from '../shared/prefs.jsx';

/** Microphone button with live rings that follow your voice level. Calls onText with the final transcript. */
export default function VoiceButton({ onText, label = 'Speak', size = 'md', showTranscript = true }) {
  const { language } = usePrefs();
  const { state, interim, level, start, stop, supported } = useListener({ lang: language, onFinal: onText });
  if (!supported) return <span className="t-xs t-muted row gap-1"><MicOff size={14} aria-hidden="true" />Voice input isn’t supported in this browser.</span>;
  const listening = state === 'listening';
  return <div className={`voice voice-${size}`}>
    <button type="button" className={`voice-btn ${listening ? 'is-on' : ''}`} onClick={listening ? stop : start} aria-pressed={listening} aria-label={listening ? 'Stop listening' : label} style={{ '--lvl': level }}>
      <span className="voice-ring r1" aria-hidden="true" /><span className="voice-ring r2" aria-hidden="true" />
      {listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
    </button>
    {showTranscript && <span className="voice-text" aria-live="polite">{listening ? (interim || 'Listening… speak now') : state === 'error' ? 'Microphone unavailable — check permission.' : label}</span>}
  </div>;
}
