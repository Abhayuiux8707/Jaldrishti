import React, { Suspense, lazy, useEffect } from 'react';
import CommunityApp from '../community/CommunityApp.jsx';
import { IS_OPS, useRoute } from '../shared/router.js';

const OpsApp = lazy(() => import('../authority/OpsApp.jsx'));

export default function App() {
  const route = useRoute();
  useEffect(() => {
    if (IS_OPS && route[0] !== 'ops') window.location.replace('#/ops');
    if (!IS_OPS && route[0] === 'ops') window.location.replace('/ops/');
  }, [route]);
  if (IS_OPS) return <Suspense fallback={<div className="onboard"><span className="t-muted">Loading command dashboard…</span></div>}>{route[0] === 'ops' ? <OpsApp /> : null}</Suspense>;
  return <CommunityApp />;
}
