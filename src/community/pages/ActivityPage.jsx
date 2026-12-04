import React, { useState } from 'react';
import { Alert, Button, Card, Icon, SectionTitle, StatusTag, Text } from '../../shared/components/Ui.jsx';
import ReportList from '../components/ReportList.jsx';
import { safetyGuides } from '../data/mockData.js';
import { loadSavedGuides } from '../state/reportStore.js';

export default function ActivityPage({ reports, onOpenReport, onNavigate, dataMode, syncState }) {
  const [tab, setTab] = useState('reports');
  const savedGuides = loadSavedGuides();
  return <div className="page-content ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="My activity" title="Your activity on this device" description={dataMode === 'backend' ? 'Reports you submitted from this browser are listed here. Server persistence is confirmed per report; there is no login or identity-based ownership yet.' : 'Only reports you save in this browser appear here. No account or server sync is enabled.'} />
    <div className="activity-tabs ux4g-tab ux4g-tab-underline ux4g-tab-m"><ul className="ux4g-tab-list ux4g-flex-wrap" role="tablist" aria-label="Activity views">
      <li role="tab" tabIndex={tab === 'reports' ? 0 : -1} aria-selected={tab === 'reports'} className={`ux4g-tab-item ${tab === 'reports' ? 'is-active' : ''}`} onClick={() => setTab('reports')} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setTab('reports'); } }}>My reports ({reports.length})</li>
      <li role="tab" tabIndex={tab === 'saved' ? 0 : -1} aria-selected={tab === 'saved'} className={`ux4g-tab-item ${tab === 'saved' ? 'is-active' : ''}`} onClick={() => setTab('saved')} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setTab('saved'); } }}>Saved guidance ({savedGuides.length})</li>
    </ul></div>
    {tab === 'reports' ? <>
      {dataMode === 'backend' && syncState?.message && <Alert tone={syncState.state === 'failed' ? 'warning' : 'info'} icon={syncState.state === 'failed' ? 'sync_problem' : 'sync'}><Text scale="body-s">{syncState.message}</Text></Alert>}
      <Alert tone="info" icon="save"><Text scale="body-s">{dataMode === 'backend' ? 'Reports submitted from this browser. Their status is checked with the server each time you open this page. There is no login yet, so other devices will not show these reports.' : 'Saved reports are stored in this browser only. They are not sent to authorities.'}</Text></Alert>
      {reports.length ? <ReportList reports={reports} onOpenReport={onOpenReport} /> : <div className="empty-state"><Icon>description</Icon><Text as="h2" scale="heading-s" strong>No reports yet</Text><Text scale="body-s">Reports you submit from this browser will appear here.</Text><Button variant="outline" size="m" icon="add_location_alt" onClick={() => onNavigate('report')}>Submit a report</Button></div>}
    </> : savedGuides.length ? <div className="saved-guides-list">
      {savedGuides.map((item) => <Card key={item.hazard} className="saved-guide-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="saved-guide-heading"><Icon>bookmark</Icon><Text as="h2" scale="title-s" strong>{safetyGuides[item.hazard]?.label ?? 'Safety guide'}</Text><StatusTag tone="neutral">Saved on this device</StatusTag></div><Text scale="label-s">Saved {item.savedAt}</Text><Button variant="quiet" size="m" icon="health_and_safety" onClick={() => onNavigate('prepare')}>Open safety guidance</Button></div></Card>)}
    </div> : <div className="empty-state"><Icon>bookmark_border</Icon><Text as="h2" scale="heading-s" strong>No saved guidance yet</Text><Text scale="body-s">Save a flood or landslide guide from Prepare to keep it in this browser.</Text><Button variant="outline" size="m" icon="health_and_safety" onClick={() => onNavigate('prepare')}>Browse safety guidance</Button></div>}
  </div>;
}
