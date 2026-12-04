import React from 'react';
import { createRoot } from 'react-dom/client';
import 'ux4g-web-components/styles.css';
import 'ux4g-web-components/design-system';
import App from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
