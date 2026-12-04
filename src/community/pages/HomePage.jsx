import React, { useEffect, useState } from 'react';
import { Siren, CloudRain, ArrowRight, BellOff, BookOpenCheck, Clock3, Map, MessageCircleQuestion, Phone, Plus, ShieldAlert, Users } from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '../../design/ui.jsx';
import { listReports } from '../../shared/api/client.js';
import { openAlert, useDistrictAlerts } from '../components/DistrictAlerts.jsx';
import { AlertNotice } from '../../shared/alerts.jsx';
import { navigate } from '../../shared/router.js';
import { useReportsStore } from '../../shared/offline/store.js';
import { OPERATIONAL, VERIFICATION, timeAgo } from '../../shared/domain.js';
import { ConnectivityPill } from '../CommunityApp.jsx';
import { ActiveReportCard } from '../components/StatusUpdates.jsx';
import { WeatherNowChip } from '../../shared/weather/live.jsx';
import { RainOutlook, ReportCard, useRain, rainSummary } from '../components/parts.jsx';

export default function HomePage({ region, connectivity, outboxCount }) {
  const rain = useRain(region);
  const { mine } = useReportsStore();
  const [nearby, setNearby] = useState({ status: 'loading', items: [] });
  const alerts = useDistrictAlerts(region.label);

  useEffect(() => {
    let live = true;
    setNearby({ status: 'loading', items: [] });
    listReports({ area: region.label, page_size: 4 }).then((r) => live && setNearby({ status: 'ready', items: r.data, total: r.pagination.total })).catch(() => live && setNearby({ status: 'error', items: [] }));
    return () => { live = false; };
  }, [region.value]);

  const hasAlerts = alerts.items.length > 0;
  const rainText = rain.status === 'ready' ? rainSummary(rain.points).band.label : rain.status === 'loading' ? 'Loading forecast…' : 'Forecast unavailable';

  return <div className="stack gap-6">
    <ActiveReportCard />
    {hasAlerts && <section className="stack gap-3" aria-label="Active alerts">{alerts.items.map((a) => <AlertNotice key={a.id} alert={a} compact onOpen={() => openAlert(a)} />)}</section>}
    <section className="hero" aria-labelledby="hero-title">
      <div className="stack gap-5" style={{ position: 'relative', zIndex: 1 }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <span className="t-eyebrow">Your area · {region.region}</span>
          <ConnectivityPill connectivity={connectivity} outboxCount={outboxCount} />
        </div>
        <div className="stack gap-3">
          <h1 id="hero-title" className="t-display" style={{ color: '#fff' }}>{region.label}</h1>
          <WeatherNowChip center={region.center} className="hero-status hero-wx" />
          <span className={`hero-status${hasAlerts ? ' is-alert' : ''}`}>{hasAlerts ? <ShieldAlert aria-hidden="true" /> : <BellOff aria-hidden="true" />}{hasAlerts ? `${alerts.items.length} active alert${alerts.items.length > 1 ? 's' : ''} from district officials` : 'No active alerts from district officials'}</span>
          <p style={{ maxWidth: '58ch', color: 'rgb(255 255 255 / 0.86)' }}>
            {hasAlerts ? 'Read the alert and follow the steps. If anyone is in danger, call for help first.' : 'National warnings (IMD, NDMA, DHM Nepal) are not connected yet, so “no alert” here does not mean your area is safe. Follow local radio and official channels.'}
          </p>
        </div>
        <div className="now-strip">
          <button type="button" className="now-tile" onClick={() => document.getElementById('rain-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><CloudRain size={18} aria-hidden="true" /><strong>{rain.status === 'ready' ? `${rainSummary(rain.points).total} mm` : '—'}</strong><span>{rainText}</span></button>
          <button type="button" className="now-tile" onClick={() => navigate('reports')}><Users size={18} aria-hidden="true" /><strong>{nearby.status === 'ready' ? nearby.total : '—'}</strong><span>Reports in {region.label}</span></button>
          <button type="button" className={`now-tile${hasAlerts ? ' is-alert' : ''}`} onClick={() => (hasAlerts ? openAlert(alerts.items[0]) : navigate('help'))}>{hasAlerts ? <ShieldAlert size={18} aria-hidden="true" /> : <BellOff size={18} aria-hidden="true" />}<strong>{hasAlerts ? alerts.items.length : 'None'}</strong><span>{hasAlerts ? 'Active alerts' : 'Active alerts right now'}</span></button>
        </div>
        <div className="home-hero-actions">
          <Button variant="primary" size="lg" icon={Plus} onClick={() => navigate('report')}>Report what you see</Button>
          <Button variant="danger" size="lg" icon={Siren} onClick={() => window.dispatchEvent(new Event('jaldrishti:sos'))}>SOS · Get help</Button>
        </div>
      </div>
    </section>

    <div className="quick-grid">
      {[
        { label: 'Map', sub: 'Reports and rain around you', icon: Map, tone: 'brand', to: 'map' },
        { label: 'Prepare', sub: 'Before, during and after', icon: BookOpenCheck, tone: 'success', to: 'prepare' },
        { label: 'Ask', sub: 'Plain-language answers', icon: MessageCircleQuestion, tone: 'info', to: 'assistant' },
        { label: 'Community', sub: 'What others are reporting', icon: Users, tone: 'advisory', to: 'reports' },
      ].map((q) => <button type="button" key={q.to} className="card card-link quick" onClick={() => navigate(q.to)}>
        <span className={`quick-icon tone-${q.tone}`}><q.icon aria-hidden="true" /></span>
        <span className="stack gap-1"><span className="t-strong">{q.label}</span><span className="t-xs t-muted">{q.sub}</span></span>
      </button>)}
    </div>

    <div className="home-grid">
      <div className="stack gap-5">
        <div id="rain-card" style={{ scrollMarginTop: 80 }}><RainOutlook region={region} rain={rain} /></div>
        <section className="stack gap-3" aria-labelledby="nearby-title">
          <div className="section-head"><h2 id="nearby-title" className="t-h3">Recent reports near you</h2><Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('reports')}>See all</Button></div>
          {nearby.status === 'loading' && [0, 1].map((i) => <Card key={i} pad><Skeleton height={56} /></Card>)}
          {nearby.status === 'error' && <Card><EmptyState icon={BellOff} title="Reports could not be loaded">The server is unreachable. You can still create a report — it will send when you are back online.</EmptyState></Card>}
          {nearby.status === 'ready' && (nearby.items.length ? nearby.items.map((r) => <ReportCard key={r.id} report={r} />) : <Card><EmptyState icon={Users} title="No reports in this area yet">When people in {region.label} report flooding, landslides or blocked roads, they appear here.</EmptyState></Card>)}
        </section>
      </div>
      <aside className="stack gap-5" aria-label="Your activity">
        <Card pad>
          <div className="stack gap-4">
            <div className="row between"><h2 className="card-title">Your reports</h2><Button variant="ghost" size="sm" onClick={() => navigate('mine')}>Open</Button></div>
            {mine.length || outboxCount ? <div className="list" style={{ margin: '0 calc(var(--s-5) * -1)' }}>
              {outboxCount > 0 && <button type="button" className="list-item" onClick={() => navigate('mine')}><span className="avatar-icon sm tone-advisory"><Clock3 aria-hidden="true" /></span><span className="grow t-sm"><strong>{outboxCount} waiting to send</strong><br /><span className="t-muted">Will send automatically when connected</span></span></button>}
              {mine.slice(0, 3).map((m) => { const v = VERIFICATION[m.verification_state] ?? VERIFICATION.unverified; return <button type="button" key={m.id} className="list-item" onClick={() => navigate(`reports/${m.id}`)}>
                <span className={`avatar-icon sm tone-${v.tone}`}><v.icon aria-hidden="true" /></span>
                <span className="grow stack gap-1"><span className="row gap-2"><span className="t-sm t-strong t-mono">{m.report_number}</span>{m.unseen_update && <span className="new-update">Updated</span>}</span><span className="t-xs t-muted">{v.label}{m.operational_state && m.operational_state !== 'new' ? ` · ${OPERATIONAL[m.operational_state]?.label}` : ''} · {timeAgo(m.created_at)}</span></span>
              </button>; })}
            </div> : <p className="t-sm t-muted">Reports you send from this device appear here, with their review status.</p>}
          </div>
        </Card>
        <Card pad>
          <div className="stack gap-3">
            <span className="t-eyebrow">If someone is in danger</span>
            <p className="t-sm t-secondary">Call emergency services first. A report is not a rescue request.</p>
            <a className="btn btn-danger btn-block" href="tel:112"><Phone aria-hidden="true" />Call 112</a>
            <span className="t-xs t-muted">India emergency number. In Nepal call 100. See Help for others.</span>
          </div>
        </Card>
      </aside>
    </div>
  </div>;
}
