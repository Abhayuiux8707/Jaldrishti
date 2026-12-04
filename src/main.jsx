import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './design/tokens.css';
import './design/base.css';
import './design/components.css';
import './design/layout.css';
import './design/features.css';
import { PrefsProvider } from './shared/prefs.jsx';
import { ToastProvider } from './design/ui.jsx';
import App from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PrefsProvider><ToastProvider><App /></ToastProvider></PrefsProvider>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
