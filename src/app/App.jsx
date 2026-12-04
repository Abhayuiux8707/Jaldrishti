import React, { Suspense, lazy } from 'react';
import CommunityApp from '../community/CommunityApp.jsx';
import { useRoute } from '../shared/router.js';

const OpsApp = lazy(() => import('../authority/OpsApp.jsx'));

export default function App() {
  const route = useRoute();
  if (route[0] === 'ops') return <Suspense fallback={<div className="onboard"><span className="t-muted">Loading console…</span></div>}><OpsApp /></Suspense>;
  return <CommunityApp />;
}
