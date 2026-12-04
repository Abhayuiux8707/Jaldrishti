import React, { useState } from 'react';
import { Alert, Button, Card, Icon, SectionTitle, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { alertScenarios } from '../data/mockData.js';

const informationLabels = {
  unavailable: 'Live source unavailable',
  fresh: 'Fresh sample data',
  stale: 'Delayed sample data',
  incomplete: 'Incomplete sample coverage',
};

export default function AlertDetailPage({ level, informationState, onBack, onNavigate }) {
  const [whyOpen, setWhyOpen] = useState(true);
  const scenario = alertScenarios[level] ?? alertScenarios.normal;
  const isScenario = level !== 'normal';
  const tone = isScenario ? scenario.severity === 'error' ? 'error' : 'warning' : 'info';

  return <div className="page-content ux4g-grid ux4g-gap-l">
    <Button variant="quiet" size="m" icon="arrow_back" onClick={onBack}>Back to community home</Button>
    <SectionTitle eyebrow={isScenario ? 'Demo alert details' : 'Situation details'} title={isScenario ? scenario.title : 'Alert status unavailable'} description="Hazard state and information freshness are separate. Every alert shown here is illustrative." />
    <Alert tone={tone} icon={level === 'critical' ? 'warning' : 'campaign'}>
      <Text as="strong" scale="body-m" strong>{scenario.message}</Text>
      <Text scale="body-s">{isScenario ? 'This is a preview scenario only; it is not an issued public warning.' : 'No live alert service is connected. This does not mean local authorities have issued an all-clear.'}</Text>
    </Alert>
    <Card className="alert-detail-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <div className="alert-detail-heading"><Text as="h2" scale="heading-s" strong>Information and source</Text><StatusTag tone="neutral">{informationLabels[informationState] ?? informationLabels.unavailable}</StatusTag></div>
      <dl className="detail-list">
        <div><dt><Text as="span" scale="label-s">Hazard state</Text></dt><dd><Text as="span" scale="body-s">{isScenario ? `${scenario.label} · demo only` : 'Not available'}</Text></dd></div>
        <div><dt><Text as="span" scale="label-s">Affected area</Text></dt><dd><Text as="span" scale="body-s">Selected demo area only; no geospatial targeting</Text></dd></div>
        <div><dt><Text as="span" scale="label-s">Issued</Text></dt><dd><Text as="span" scale="body-s">{scenario.issued}</Text></dd></div>
        <div><dt><Text as="span" scale="label-s">Updated</Text></dt><dd><Text as="span" scale="body-s">{scenario.updated}</Text></dd></div>
        <div><dt><Text as="span" scale="label-s">Source</Text></dt><dd><Text as="span" scale="body-s">{scenario.source}</Text></dd></div>
      </dl>
    </div></Card>
    <Card className="alert-actions-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <Text as="h2" scale="heading-s" strong>Recommended next steps</Text>
      <ol className="action-guidance-list">{scenario.actions.map((action) => <li key={action}><Icon>check_circle</Icon><Text scale="body-m">{action}</Text></li>)}</ol>
      <Text scale="body-xs" className="caution-note">For current instructions, rely on verified official local warnings and emergency responders.</Text>
      <div className="situation-actions ux4g-gap-s">
        <Button variant="outline" size="m" icon="health_and_safety" onClick={() => onNavigate('prepare')}>Open safety guidance</Button>
        <Button variant="quiet" size="m" icon="support_agent" onClick={() => onNavigate('help')}>Get help</Button>
      </div>
    </div></Card>
    <section className="ux4g-accordion ux4g-accordion-arrow-right ux4g-accordion-bordered alert-why">
      <div className="ux4g-accordion__item">
        <button className="ux4g-accordion__header" type="button" aria-expanded={whyOpen} onClick={() => setWhyOpen((open) => !open)}>Why am I seeing this?</button>
        {whyOpen && <div className="ux4g-accordion__body ux4g-grid ux4g-gap-s"><Text scale="body-s">{scenario.why}</Text></div>}
      </div>
    </section>
  </div>;
}
