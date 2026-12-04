import React from 'react';
import { Alert, Button, Card, Icon, SectionTitle, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { incidentCategories, reportStatuses, statusSequence } from '../data/mockData.js';

export default function ReportDetailPage({ report, notice, onBack, onAdvance, syncState }) {
  if (!report) return <div className="page-content ux4g-grid ux4g-gap-l"><Button variant="quiet" size="m" icon="arrow_back" onClick={onBack}>Back</Button><div className="empty-state"><Icon>search_off</Icon><Text as="h1" scale="heading-s" strong>Report not found</Text><Text scale="body-s">This report is no longer available in the current browser session.</Text></div></div>;
  const status = reportStatuses[report.status] ?? reportStatuses.draft;
  const category = incidentCategories.find((item) => item.value === report.category)?.label ?? 'Community report';
  const currentIndex = Math.max(0, statusSequence.indexOf(report.status));
  const canAdvance = report.isLocal && currentIndex < statusSequence.length - 1;
  const timeline = report.timeline?.length ? report.timeline : [{ status: report.status, label: status.label, time: report.updated ?? 'Example timestamp' }];

  return <div className="page-content report-detail-page ux4g-grid ux4g-gap-l">
    <Button variant="quiet" size="m" icon="arrow_back" onClick={onBack}>Back to reports</Button>
    <SectionTitle eyebrow={report.isBackend ? 'Submitted report · status from server' : report.isLocal ? 'Saved report · this device' : 'Sample community report'} title={category} description={`Report reference · ${report.reportNumber ?? report.id}`} />
    {report.isBackend && <Alert tone="success" icon="cloud_done"><Text scale="body-s">Received and persisted by the JALDRISHTI API. This is not incident verification, an emergency request, or a notification to responders.</Text>{notice && <Text scale="body-s">{notice}</Text>}</Alert>}
    {report.isBackend && syncState?.state === 'failed' && <Alert tone="warning" icon="sync_problem"><Text scale="body-s">{syncState.message}</Text></Alert>}
    {report.isLocal && <Alert tone="info" icon="save"><Text scale="body-s">Saved in this browser only. It has not been sent or received by an authority, and it is not a rescue request.</Text>{notice && <Text scale="body-s">{notice}</Text>}</Alert>}
    {!report.isLocal && !report.isBackend && <Alert tone="info" icon="science"><Text scale="body-s">This is a sample report. Its status and details do not describe a real incident.</Text></Alert>}
    <Card className="report-detail-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <div className="report-detail-status"><Text as="h2" scale="heading-s" strong>{report.isBackend ? 'Verification status' : 'Report status'}</Text><StatusTag tone={status.tone}>{status.label}</StatusTag></div>
      <Text scale="body-s">{status.description}</Text>
      <div className="detail-list report-detail-meta">
        {report.isBackend && <div><Text as="span" scale="label-s">Response status</Text><Text scale="body-s">{report.operationalLabel ?? 'Not available'}</Text></div>}
        <div><Text as="span" scale="label-s">Location</Text><Text scale="body-s">{report.location}</Text></div>
        {report.locationPrecision && <div><Text as="span" scale="label-s">Location detail</Text><Text scale="body-s">{report.locationPrecisionLabel ?? ({ approximate: 'Selected area · approximate', unknown: 'Unknown', map: 'Map marker', manual: 'Place entered by reporter' }[report.locationPrecision] ?? report.locationPrecision)}</Text></div>}
        <div><Text as="span" scale="label-s">Description</Text><Text scale="body-s">{report.description}</Text></div>
        <div><Text as="span" scale="label-s">Photo</Text><Text scale="body-s">{report.photoName || 'No photo attached'}</Text></div>
        <div><Text as="span" scale="label-s">Source</Text><Text scale="body-s">{report.source ?? 'Sample community report'}</Text></div>
        <div><Text as="span" scale="label-s">Updated</Text><Text scale="body-s">{report.updated ?? 'Example timestamp'}</Text></div>
      </div>
    </div></Card>
    <Card className="report-timeline-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <div className="section-heading-row"><div><Text as="h2" scale="heading-s" strong>Status timeline</Text><Text scale="body-xs">{report.isBackend ? 'Receipt is separate from verification and response status.' : 'All lifecycle changes below are simulated demo states.'}</Text></div><Icon>timeline</Icon></div>
      {!report.isBackend && <div className="ux4g-status-pipeline-stepper ux4g-status-pipeline-horizontal" aria-label={`Current demo status: ${status.label}`}>
        {statusSequence.map((item, index) => <div key={item} className={`ux4g-status-pipeline-step ${index < currentIndex ? 'completed' : index === currentIndex ? 'active' : ''}`}><Text as="span" scale="label-s">{reportStatuses[item].label.replace(' · demo', '').replace(' · simulated', '')}</Text></div>)}
      </div>}
      <ol className="timeline-events">{timeline.map((event, index) => <li key={`${event.status}-${event.time}-${index}`}><span className="timeline-dot ux4g-b-1 ux4g-border-primary ux4g-radius-full" aria-hidden="true" /><div><Text as="strong" scale="body-s" strong>{reportStatuses[event.status]?.label ?? event.label}</Text><Text as="span" scale="label-s">{event.time}</Text></div></li>)}</ol>
      {canAdvance && <Button variant="outline" size="m" icon="play_arrow" onClick={() => onAdvance(report)}>Simulate next status</Button>}
      {report.isLocal && report.status === 'resolved' && <Text scale="label-s">This demo report has reached its last simulated status.</Text>}
    </div></Card>
  </div>;
}
