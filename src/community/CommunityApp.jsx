import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BookOpenCheck, CloudOff, Droplets, Home, LifeBuoy, ListChecks, Map, MapPin, MessageCircleQuestion, Plus, Settings, Wifi, WifiOff } from 'lucide-react';
import { useRoute, navigate } from '../shared/router.js';
import { usePrefs } from '../shared/prefs.jsx';
import { regionOf } from '../shared/domain.js';
import { useConnectivity, useReportsStore } from '../shared/offline/store.js';
import { IconButton } from '../design/ui.jsx';
import HomePage from './pages/HomePage.jsx';
import ReportFlow from './pages/ReportFlow.jsx';
import ReportsFeed from './pages/ReportsFeed.jsx';
import ReportDetail from './pages/ReportDetail.jsx';
import MyReports from './pages/MyReports.jsx';
import PreparePage from './pages/PreparePage.jsx';
import HelpPage from './pages/HelpPage.jsx';
import AssistantPage from './pages/AssistantPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import Onboarding from './pages/Onboarding.jsx';

const MapPage = lazy(() => import('./pages/MapPage.jsx'));

const TABS = [
  { path: '', label: 'Home', icon: Home },
  { path: 'map', label: 'Map', icon: Map },
  { path: 'report', label: 'Report', icon: Plus, primary: true },
  { path: 'prepare', label: 'Prepare', icon: BookOpenCheck },
  { path: 'mine', label: 'My reports', icon: ListChecks },
];
const DESKTOP = [...TABS.filter((t) => !t.primary), { path: 'reports', label: 'Community', icon: Droplets }, { path: 'help', label: 'Help', icon: LifeBuoy }];

export function ConnectivityPill({ connectivity, outboxCount }) {
  const { device, server } = connectivity;
  const state = device === 'offline' ? { tone: 'warning', icon: WifiOff, label: 'Offline' }
    : server === 'unreachable' ? { tone: 'advisory', icon: CloudOff, label: 'Server unreachable' }
      : server === 'checking' ? { tone: 'neutral', icon: Wifi, label: 'Checking connection' }
        : { tone: 'success', icon: Wifi, label: 'Connected' };
  return <span className={`status-pill tone-${state.tone}`} role="status">
    <state.icon aria-hidden="true" />{state.label}{outboxCount ? ` · ${outboxCount} waiting to send` : ''}
  </span>;
}

export default function CommunityApp() {
  const route = useRoute();
  const prefs = usePrefs();
  const connectivity = useConnectivity();
  const { outbox } = useReportsStore();
  const mainRef = useRef(null);
  const region = regionOf(prefs.region);
  const [section, id] = route;
  const current = section ?? '';

  useEffect(() => { window.scrollTo(0, 0); mainRef.current?.focus({ preventScroll: true }); }, [current, id]);

  if (!prefs.onboarded) return <Onboarding />;

  let page;
  switch (current) {
    case 'map': page = <MapPage region={region} />; break;
    case 'report': page = <ReportFlow region={region} connectivity={connectivity} />; break;
    case 'reports': page = id ? <ReportDetail id={id} /> : <ReportsFeed region={region} />; break;
    case 'mine': page = <MyReports connectivity={connectivity} />; break;
    case 'prepare': page = <PreparePage />; break;
    case 'help': page = <HelpPage />; break;
    case 'assistant': page = <AssistantPage region={region} />; break;
    case 'settings': page = <SettingsPage />; break;
    default: page = <HomePage region={region} connectivity={connectivity} outboxCount={outbox.length} />;
  }
  const isActive = (path) => current === path;

  return <div className="c-app">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="c-top">
      <div className="c-top-inner">
        <button type="button" className="brand" onClick={() => navigate('')} aria-label="JALDRISHTI home">
          <span className="brand-mark" aria-hidden="true"><Droplets /></span>
          <span><span className="brand-name">JALDRISHTI</span><span className="brand-sub">Community</span></span>
        </button>
        <nav className="c-desktop-nav" aria-label="Main">
          {DESKTOP.map((t) => <button type="button" key={t.path} aria-current={isActive(t.path) ? 'page' : undefined} onClick={() => navigate(t.path)}><t.icon aria-hidden="true" />{t.label}</button>)}
        </nav>
        <div className="grow" />
        <button type="button" className="area-pill" onClick={() => navigate('settings')} aria-label={`Area: ${region.label}, ${region.region}. Change in settings`}><MapPin aria-hidden="true" />{region.label}</button>
        <IconButton icon={MessageCircleQuestion} label="Ask the assistant" onClick={() => navigate('assistant')} />
        <IconButton icon={Settings} label="Settings" onClick={() => navigate('settings')} />
      </div>
    </header>
    <main id="main" className="c-main" ref={mainRef} tabIndex={-1}>
      <Suspense fallback={<div className="skeleton" style={{ height: 420, borderRadius: 16 }} />}>{page}</Suspense>
    </main>
    <nav className="c-bottom" aria-label="Main">
      {TABS.map((t) => <button type="button" key={t.path} className={`c-tab ${t.primary ? 'c-tab-report' : ''}`} aria-current={isActive(t.path) ? 'page' : undefined} onClick={() => navigate(t.path)}>
        {t.primary ? <span className="fab" aria-hidden="true"><t.icon /></span> : <t.icon aria-hidden="true" />}
        <span>{t.label}</span>
      </button>)}
    </nav>
  </div>;
}
