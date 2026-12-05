import Splash from './components/Splash.jsx';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import SosSheet from './components/SosSheet.jsx';
import { LogoMark } from '../design/Logo.jsx';
import { BookOpenCheck, CloudOff, Droplets, Home, LifeBuoy, ListChecks, Map, MapPin, MessageCircleQuestion, Plus, Settings, Wifi, WifiOff, Siren, Mic } from 'lucide-react';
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
import { StatusUpdateBanner, useStatusSync } from './components/StatusUpdates.jsx';
import { AlertTakeover } from './components/DistrictAlerts.jsx';

const MapPage = lazy(() => import('./pages/MapPage.jsx'));

const TABS = [
  { path: '', label: 'Home', icon: Home },
  { path: 'map', label: 'Map', icon: Map },
  { path: 'sos', label: 'SOS', icon: Siren, sos: true },
  { path: 'report', label: 'Report', icon: Plus },
  { path: 'prepare', label: 'Prepare', icon: BookOpenCheck },
];
const DESKTOP = [{ path: '', label: 'Home', icon: Home }, { path: 'map', label: 'Map', icon: Map }, { path: 'report', label: 'Report', icon: Plus }, { path: 'prepare', label: 'Prepare', icon: BookOpenCheck }, { path: 'reports', label: 'Community', icon: Droplets }, { path: 'mine', label: 'My reports', icon: ListChecks }];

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
  const { outbox, mine } = useReportsStore();
  const unseen = mine.filter((m) => m.unseen_update).length;
  const mainRef = useRef(null);
  const region = regionOf(prefs.region);
  const [section, id] = route;
  const current = section ?? '';
  const [sos, setSos] = useState(false);
  useEffect(() => { const o = () => setSos(true); window.addEventListener('jaldrishti:sos', o); return () => window.removeEventListener('jaldrishti:sos', o); }, []);
  useEffect(() => { if (current === 'sos') { setSos(true); navigate(''); } }, [current]);

  useStatusSync(connectivity);
  useEffect(() => { window.scrollTo(0, 0); mainRef.current?.focus({ preventScroll: true }); }, [current, id]);

  if (!prefs.onboarded) return <><Splash /><Onboarding /></>;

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
          <LogoMark size={38} variant="community" />
          <span><span className="brand-name">JALDRISHTI</span><span className="brand-sub">Community</span></span>
        </button>
        <nav className="c-desktop-nav" aria-label="Main">
          {DESKTOP.map((t) => <button type="button" key={t.path} aria-current={isActive(t.path) ? 'page' : undefined} onClick={() => navigate(t.path)}><t.icon aria-hidden="true" />{t.label}{t.path === 'mine' && unseen > 0 && <span className="nav-dot" aria-label={`${unseen} updates`} />}</button>)}
        </nav>
        <div className="grow" />
        <button type="button" className="area-pill" onClick={() => navigate('settings')} aria-label={`Area: ${region.label}, ${region.region}. Change in settings`}><MapPin aria-hidden="true" />{region.label}</button>
        <button type="button" className="sos-top" onClick={() => setSos(true)}><Siren aria-hidden="true" />SOS</button>
        <IconButton icon={Mic} label="Talk to the assistant" onClick={() => navigate('assistant')} />
        <IconButton icon={Settings} label="Settings" onClick={() => navigate('settings')} />
      </div>
    </header>
    <main id="main" className="c-main" ref={mainRef} tabIndex={-1}>
      <Suspense fallback={<div className="skeleton" style={{ height: 420, borderRadius: 16 }} />}>{page}</Suspense>
    </main>
    <nav className="c-bottom" aria-label="Main">
      {TABS.map((t) => t.sos ? <button type="button" key="sos" className="c-tab c-tab-sos" onClick={() => setSos(true)} aria-label="SOS — get help now">
        <span className="sos-fab" aria-hidden="true"><span className="sos-fab-pulse" />SOS</span>
      </button> : <button type="button" key={t.path} className="c-tab" aria-current={isActive(t.path) ? 'page' : undefined} onClick={() => navigate(t.path)}>
        <t.icon aria-hidden="true" /><span>{t.label}</span>
      </button>)}
    </nav>
    <StatusUpdateBanner />
    <AlertTakeover district={region.label} emergencyNumber={region.country === 'NP' ? '100' : '112'} />
    <SosSheet open={sos} onClose={() => setSos(false)} region={region} />
    <Splash />
  </div>;
}
