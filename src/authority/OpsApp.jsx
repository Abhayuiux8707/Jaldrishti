import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { LogoMark } from '../design/Logo.jsx';
import { ClipboardList, Database, Megaphone, LayoutDashboard, LogOut, Map as MapIcon, Menu, Moon, ScrollText, Sun, Workflow } from 'lucide-react';
import { Button, Callout, Field, IconButton } from '../design/ui.jsx';
import { ApiError, getAuthConfig, getSession, opsOverview, signIn, signOut } from '../shared/api/client.js';
import { navigate, openCommunity, useRoute } from '../shared/router.js';
import { usePrefs } from '../shared/prefs.jsx';
import { AlertBell, AlertStack, useLiveFeed } from './LiveAlerts.jsx';

const Overview = lazy(() => import('./pages/Overview.jsx'));
const Queue = lazy(() => import('./pages/Queue.jsx'));
const Incidents = lazy(() => import('./pages/Incidents.jsx'));
const OpsMap = lazy(() => import('./pages/OpsMap.jsx'));
const Sources = lazy(() => import('./pages/Sources.jsx'));
const Audit = lazy(() => import('./pages/Audit.jsx'));
const Alerts = lazy(() => import('./pages/Alerts.jsx'));

const NAV = [
  { id: '', label: 'Overview', icon: LayoutDashboard },
  { id: 'queue', label: 'Review queue', icon: ClipboardList, count: 'awaiting_review' },
  { id: 'incidents', label: 'Incidents', icon: Workflow },
  { id: 'alerts', label: 'Community alerts', icon: Megaphone },
  { id: 'map', label: 'Live map', icon: MapIcon },
  { id: 'sources', label: 'Data sources', icon: Database },
  { id: 'audit', label: 'Audit log', icon: ScrollText },
];
const ROLE_LABEL = { reviewer: 'Reviewer', coordinator: 'Coordinator', admin: 'Administrator' };

function Login({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(true); // drop public/images/ops-login.jpg to show a photo here
  const [open, setOpen] = useState(false); // public demo: no account needed
  useEffect(() => { getAuthConfig().then((c) => setOpen(Boolean(c.open_access))); }, []);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { onDone(await signIn(email, password)); }
    catch (err) { setError(err instanceof ApiError && err.status === 401 ? 'Email or password is incorrect.' : 'Could not reach the JALDRISHTI server. Check that the API is running.'); }
    finally { setBusy(false); }
  }
  return <div className="login">
    <div className={`login-art${photo ? ' has-photo' : ''}`}>
      {photo && <img className="login-photo" src="/images/ops-login.jpg" alt="" onError={() => setPhoto(false)} />}
      <div className="brand row gap-3"><LogoMark size={38} variant="ops" /><span><span className="t-strong" style={{ fontSize: '1.15rem' }}>JALDRISHTI</span><span className="brand-sub">Authority console</span></span></div>
      <div className="stack gap-4" style={{ maxWidth: 460 }}>
        <h1 style={{ fontSize: '2.4rem', lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.02em' }}>Review community reports. Coordinate the response.</h1>
        <p style={{ color: 'rgb(255 255 255 / .78)' }}>Every decision is made by a person, recorded with a reason, and visible in the audit log. Evidence is shown with its source and age — never a black-box score.</p>
        <div className="login-stats"><span><strong>Seconds</strong>citizen report to your queue</span><span><strong>Every step</strong>sent back to the citizen</span><span><strong>100%</strong>decisions by people</span></div>
      </div>
      <span className="t-xs" style={{ color: 'rgb(255 255 255 / .6)' }}>Authorised personnel only. Actions are logged.</span>
    </div>
    <div className="login-form">
      <form onSubmit={submit} className="stack gap-5" style={{ width: 'min(380px, 100%)' }}>
        <div className="stack gap-2"><h2 className="t-h2">Sign in</h2><p className="t-secondary">{open ? 'This is a public demo. No account needed: just press Sign in.' : 'Use the account issued by your administrator.'}</p></div>
        {open && <Callout tone="advisory">Demo console. Anything you do here is labelled as "Demo visitor" and resets automatically.</Callout>}
        {error && <Callout tone="critical">{error}</Callout>}
        <Field label="Work email"><input className="input" type="email" autoComplete="username" required={!open} placeholder={open ? 'Optional in the demo' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><input className="input" type="password" autoComplete="current-password" required={!open} placeholder={open ? 'Optional in the demo' : undefined} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Button type="submit" variant="primary" size="lg" block loading={busy}>Sign in</Button>
        <button type="button" className="back-link" onClick={openCommunity}>← Open the community app</button>
      </form>
    </div>
  </div>;
}

export default function OpsApp() {
  const route = useRoute();
  const prefs = usePrefs();
  const [user, setUser] = useState(() => getSession()?.user ?? null);
  const [menu, setMenu] = useState(false);
  const [counts, setCounts] = useState({});
  const page = route[1] ?? '';

  useEffect(() => { const out = () => setUser(null); window.addEventListener('jaldrishti:signed-out', out); return () => window.removeEventListener('jaldrishti:signed-out', out); }, []);
  const refreshCounts = useCallback(() => { opsOverview().then((r) => setCounts(r.data)).catch(() => {}); }, []);
  useEffect(() => { if (user) refreshCounts(); }, [user, page, refreshCounts]);
  useEffect(() => { setMenu(false); }, [page]);
  const feed = useLiveFeed({ enabled: Boolean(user), onNew: refreshCounts });

  if (!user) return <Login onDone={setUser} />;
  const ctx = { user, refreshCounts, theme: prefs.resolvedTheme, canCoordinate: ['coordinator', 'admin'].includes(user.role) };
  const Page = { '': Overview, queue: Queue, incidents: Incidents, map: OpsMap, sources: Sources, audit: Audit, alerts: Alerts }[page] ?? Overview;
  const initials = (user.display_name ?? user.email).split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return <div className="o-app">
    <aside className="o-side" data-open={menu} aria-label="Console navigation">
      <div className="brand row gap-3"><LogoMark size={38} variant="ops" /><span><span className="t-strong">JALDRISHTI</span><span className="brand-sub">Authority console</span></span></div>
      <span className="o-nav-label">Operations</span>
      {NAV.map((n) => <button key={n.id} type="button" className="o-nav" aria-current={page === n.id ? 'page' : undefined} onClick={() => navigate(`ops${n.id ? `/${n.id}` : ''}`)}>
        <n.icon aria-hidden="true" />{n.label}{n.count && counts[n.count] > 0 && <span className="count">{counts[n.count]}</span>}
      </button>)}
      <div className="o-user">
        <span className="o-avatar" aria-hidden="true">{initials}</span>
        <span className="stack grow" style={{ minWidth: 0 }}><span className="t-sm t-strong truncate" style={{ color: '#fff' }}>{user.display_name}</span><span className="t-xs" style={{ color: '#8fa6b4' }}>{ROLE_LABEL[user.role] ?? user.role}</span></span>
        <IconButton icon={LogOut} label="Sign out" onClick={() => { signOut(); setUser(null); }} />
      </div>
    </aside>
    {menu && <div onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, background: 'rgb(0 0 0 / .4)', zIndex: 940 }} aria-hidden="true" />}
    <div className="o-main">
      <header className="o-top">
        <IconButton className="o-menu-btn" icon={Menu} label="Open navigation" onClick={() => setMenu(true)} />
        <h1 className="t-strong grow">{NAV.find((n) => n.id === page)?.label ?? 'Overview'}</h1>
        {counts.demo_reports > 0 && <span className="badge tone-demo" title={`Includes ${counts.demo_reports} demo reports`}><span className="demo-long">Includes {counts.demo_reports} demo reports</span><span className="demo-short">Demo</span></span>}
        <span className="live-pill" data-state={feed.status.state} title="The console checks for new reports every 8 seconds"><span className="live-dot" aria-hidden="true" /><span className="live-label">{feed.status.state === 'live' ? 'Live' : feed.status.state === 'offline' ? 'Reconnecting' : 'Connecting'}</span></span>
        <AlertBell feed={feed} />
        <IconButton icon={prefs.resolvedTheme === 'dark' ? Sun : Moon} label="Toggle dark mode" onClick={() => prefs.set({ theme: prefs.resolvedTheme === 'dark' ? 'light' : 'dark' })} />
      </header>
      <Suspense fallback={<div className="o-content t-muted">Loading…</div>}><Page ctx={ctx} route={route} /></Suspense>
      <AlertStack feed={feed} />
    </div>
  </div>;
}
