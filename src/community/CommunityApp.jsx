import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import AppShell from './components/AppShell.jsx';
import HomePage from './pages/HomePage.jsx';
const ExplorePage = lazy(() => import('./pages/ExplorePage.jsx'));
import ReportFlow from './pages/ReportFlow.jsx';
import PreparePage from './pages/PreparePage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import ActivityPage from './pages/ActivityPage.jsx';
import HelpPage from './pages/HelpPage.jsx';
import CopilotPage from './pages/CopilotPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import AlertDetailPage from './pages/AlertDetailPage.jsx';
import ReportDetailPage from './pages/ReportDetailPage.jsx';
import { demoLocations, demoReports, statusSequence } from './data/mockData.js';
import { loadLocalReports, saveLocalReports } from './state/reportStore.js';
import { TextScaleProvider } from '../shared/components/Ui.jsx';
import { getApiHealth, getReportWithHistory, getReports, submitReport } from '../shared/api/client.js';
import './community.css';
import './community-polish.css';

function loadPreference(key, fallback) {
  try { return window.localStorage.getItem(key) || fallback; } catch { return fallback; }
}

export default function CommunityApp() {
  const backendMode = import.meta.env.VITE_DATA_MODE === 'backend';
  const [activeView, setActiveView] = useState('home');
  const [location, setLocation] = useState(() => loadPreference('jaldrishti.demoLocation', 'uttarakhand'));
  const [alertLevel, setAlertLevel] = useState('normal');
  const [informationState, setInformationState] = useState('unavailable');
  const [localReports, setLocalReports] = useState(loadLocalReports);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [reportLocationDraft, setReportLocationDraft] = useState('');
  const [theme, setTheme] = useState(() => loadPreference('jaldrishti.theme', 'light'));
  const [textSize, setTextSize] = useState(() => loadPreference('jaldrishti.textSize', 'standard'));
  const [language, setLanguage] = useState(() => loadPreference('jaldrishti.language', 'en'));
  const [preferenceNotice, setPreferenceNotice] = useState('');
  const [backendReports, setBackendReports] = useState([]);
  const [backendStatus, setBackendStatus] = useState(backendMode ? 'connecting' : 'demo');
  const [backendError, setBackendError] = useState('');
  const [backendReload, setBackendReload] = useState(0);
  const [syncState, setSyncState] = useState({ state: 'idle', message: '' });

  const allReports = useMemo(() => backendMode ? backendReports : [...localReports, ...demoReports], [backendMode, backendReports, localReports]);
  // Local copies come first: they hold the server-refreshed status and history.
  const selectedReport = [...localReports, ...allReports].find((report) => report.id === selectedReportId) ?? null;
  const locationLabel = demoLocations.find((item) => item.value === location)?.label ?? demoLocations[0].label;

  useEffect(() => {
    if (!backendMode) return undefined;
    let active = true;
    setBackendStatus('connecting');
    Promise.all([getApiHealth(), getReports({ area: locationLabel })]).then(([, result]) => {
      if (!active) return;
      setBackendReports(result.reports);
      setBackendStatus('connected');
      setBackendError('');
    }).catch((error) => {
      if (!active) return;
      setBackendReports([]);
      setBackendStatus('unavailable');
      setBackendError(error.message);
    });
    return () => { active = false; };
  }, [backendMode, backendReload, locationLabel]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.mode = theme;
    try { window.localStorage.setItem('jaldrishti.theme', theme); } catch { /* Preferences are optional in private browsing. */ }
  }, [theme]);

  useEffect(() => {
    try { window.localStorage.setItem('jaldrishti.demoLocation', location); } catch { /* Preferences are optional in private browsing. */ }
  }, [location]);

  useEffect(() => {
    try { window.localStorage.setItem('jaldrishti.textSize', textSize); } catch { /* Preferences are optional in private browsing. */ }
  }, [textSize]);

  useEffect(() => {
    try { window.localStorage.setItem('jaldrishti.language', language); } catch { /* Preferences are optional in private browsing. */ }
  }, [language]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const main = document.getElementById('main-content');
    const heading = main?.querySelector('.section-title h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    } else {
      main?.focus({ preventScroll: true });
    }
  }, [activeView]);

  // Server-backed reports are refreshed from the API so verification and response changes made by authorities are visible.
  useEffect(() => {
    if (!backendMode || (activeView !== 'activity' && activeView !== 'report-detail')) return undefined;
    const ids = activeView === 'report-detail'
      ? localReports.filter((item) => item.isBackend && item.id === selectedReportId).map((item) => item.id)
      : localReports.filter((item) => item.isBackend).map((item) => item.id);
    if (!ids.length) return undefined;
    let active = true;
    setSyncState({ state: 'checking', message: 'Checking the server for status updates…' });
    Promise.allSettled(ids.map((id) => getReportWithHistory(id))).then((results) => {
      if (!active) return;
      const fresh = new Map(results.filter((item) => item.status === 'fulfilled').map((item) => [item.value.id, item.value]));
      const failed = results.length - fresh.size;
      if (fresh.size) {
        setLocalReports((current) => {
          const next = current.map((item) => fresh.get(item.id) ?? item);
          saveLocalReports(next);
          return next;
        });
      }
      setSyncState(failed
        ? { state: 'failed', message: `Could not check ${failed} of ${results.length} report${results.length === 1 ? '' : 's'} with the server. The status shown may be out of date.` }
        : { state: 'checked', message: `Status checked with the server · ${new Date().toLocaleTimeString()}` });
    });
    return () => { active = false; };
  // localReports is intentionally excluded: refreshing writes to it and must not re-trigger itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendMode, activeView, selectedReportId]);

  async function createReport(report) {
    if (backendMode) {
      const { report: received } = await submitReport(report, report.id, locationLabel);
      const next = [received, ...localReports.filter((item) => item.id !== received.id)];
      setLocalReports(next);
      saveLocalReports(next);
      setBackendReports((current) => [received, ...current.filter((item) => item.id !== received.id)]);
      setSelectedReportId(received.id);
      setReportLocationDraft('');
      setPreferenceNotice('The API persisted this report. Receipt does not mean it has been verified or that responders have been notified.');
      setActiveView('report-detail');
      return;
    }
    const next = [report, ...localReports];
    setLocalReports(next);
    const stored = saveLocalReports(next);
    setSelectedReportId(report.id);
    setReportLocationDraft('');
    setPreferenceNotice(stored ? 'Report saved in this browser only. It was not sent to an authority.' : 'Browser storage is unavailable. This report will be kept only until you close this page.');
    setActiveView('report-detail');
  }

  function updateReport(reportId, update) {
    const next = localReports.map((report) => report.id === reportId ? { ...report, ...update } : report);
    setLocalReports(next);
    saveLocalReports(next);
  }

  function advanceReport(report) {
    if (!report?.isLocal) return;
    const index = statusSequence.indexOf(report.status);
    const nextStatus = statusSequence[Math.min(index + 1, statusSequence.length - 1)];
    if (nextStatus === report.status) return;
    updateReport(report.id, {
      status: nextStatus,
      updated: `Demo step · ${new Date().toLocaleString()}`,
      timeline: [...(report.timeline ?? []), { status: nextStatus, label: 'Simulated status change', time: new Date().toLocaleString() }],
    });
  }

  function openReport(reportId) {
    setSelectedReportId(reportId);
    setPreferenceNotice('');
    setActiveView('report-detail');
  }

  let page;
  const common = { onNavigate: setActiveView, onChooseLocation: (value) => { setReportLocationDraft(value); setActiveView('report'); }, onSetLocation: setLocation, location, locationLabel, reports: allReports, onOpenReport: openReport, dataMode: backendMode ? 'backend' : 'demo', backendStatus };
  switch (activeView) {
    case 'explore': page = <ExplorePage {...common} />; break;
    case 'report': page = <ReportFlow onSubmit={createReport} location={location} locationLabel={locationLabel} initialLocation={reportLocationDraft} onNavigate={setActiveView} dataMode={backendMode ? 'backend' : 'demo'} />; break;
    case 'prepare': page = <PreparePage />; break;
    case 'intelligence': page = <ReportsPage {...common} />; break;
    case 'activity': page = <ActivityPage reports={localReports} onOpenReport={openReport} onNavigate={setActiveView} dataMode={backendMode ? 'backend' : 'demo'} syncState={syncState} />; break;
    case 'help': page = <HelpPage onNavigate={setActiveView} dataMode={backendMode ? 'backend' : 'demo'} />; break;
    case 'copilot': page = <CopilotPage onNavigate={setActiveView} />; break;
    case 'settings': page = <SettingsPage theme={theme} setTheme={setTheme} textSize={textSize} setTextSize={setTextSize} language={language} setLanguage={(value) => { setLanguage(value); setPreferenceNotice('Language preference saved. This prototype’s content remains in English.'); }} location={location} setLocation={setLocation} onNavigate={setActiveView} dataMode={backendMode ? 'backend' : 'demo'} />; break;
    case 'alert-detail': page = <AlertDetailPage level={alertLevel} informationState={informationState} onBack={() => setActiveView('home')} onNavigate={setActiveView} />; break;
    case 'report-detail': page = <ReportDetailPage report={selectedReport} notice={preferenceNotice} onBack={() => setActiveView('activity')} onAdvance={advanceReport} syncState={syncState} />; break;
    default: page = <HomePage {...common} alertLevel={alertLevel} setAlertLevel={setAlertLevel} informationState={informationState} setInformationState={setInformationState} onSetLocation={setLocation} onPreferenceNotice={setPreferenceNotice} />;
  }

  return <TextScaleProvider value={textSize}>
    <div className="community-app ux4g-bg-neutral-soft" data-text-size={textSize}>
      <AppShell activeView={activeView} onNavigate={setActiveView} locationLabel={locationLabel} dataMode={backendMode ? 'backend' : 'demo'}>
        <div className="demo-banner-wrap">
          {backendMode ? backendStatus === 'connected'
            ? <p className="demo-banner ux4g-bg-neutral-soft ux4g-radius-s ux4g-px-m ux4g-py-s ux4g-gap-s" role="status"><span className="demo-banner-mark ux4g-text-primary ux4g-label-s-strong">API CONNECTED</span><span>Reports are stored by the backend. Alerts and environmental feeds are separate and may be unavailable.</span></p>
            : <div className="ux4g-alert ux4g-alert-warning" role="status"><span className="ux4g-icon-outlined" aria-hidden="true">cloud_off</span><div className="ux4g-grid ux4g-gap-xs"><strong>{backendStatus === 'connecting' ? 'Connecting to the JALDRISHTI API…' : 'Backend unavailable · demo data is not shown'}</strong>{backendError && <span>{backendError}</span>}{backendStatus === 'unavailable' && <button className="ux4g-btn ux4g-btn-text-neutral ux4g-btn-m ux4g-as-start" type="button" onClick={() => setBackendReload((count) => count + 1)}>Try again</button>}</div></div>
            : <p className="demo-banner ux4g-bg-neutral-soft ux4g-radius-s ux4g-px-m ux4g-py-s ux4g-gap-s" role="note"><span className="demo-banner-mark ux4g-text-primary ux4g-label-s-strong">DEMO</span><span>Live alerts and reports are not connected.</span></p>}
        </div>
        <Suspense fallback={<div className="page-content map-loading-state" role="status">Loading area map…</div>}>
          {page}
        </Suspense>
      </AppShell>
    </div>
  </TextScaleProvider>;
}
