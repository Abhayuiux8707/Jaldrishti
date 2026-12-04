import React, { useState } from 'react';
import { Alert, Button, Card, Icon, SectionTitle, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { guidanceSources } from '../data/mockData.js';

export default function HelpPage({ onNavigate, dataMode = 'demo' }) {
  const helpItems = [
    { title: 'Are these alerts live?', body: 'No. The alert area is a prototype. It does not connect to government warnings, weather services, or local sensors.' },
    { title: 'Will my report reach responders?', body: dataMode === 'backend' ? 'Reports in connected mode are stored by the JALDRISHTI API. They are not automatically routed to emergency responders.' : 'Reports are stored only in this browser for demonstration. No authority or responder receives them.' },
    { title: 'Can the map guide me to safety?', body: 'No. The map can show available reports and weather-model forecasts, but it does not show verified shelters or safe routes. Do not use it to choose an evacuation destination.' },
  ];
  return <div className="page-content help-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Community support" title="Get help" description="Find safety guidance and understand what support this prototype can provide." />

    <Alert tone="warning" icon="emergency"><Text as="strong" scale="body-m" strong>Emergency contacts are not configured here.</Text><Text scale="body-s">This prototype has no verified local emergency numbers or live help channel. If you are in immediate danger, use the official emergency service for your area and follow local authority instructions.</Text></Alert>

    <section className="help-priority-grid ux4g-gap-m" aria-label="Help options">
      <Card className="help-priority-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
        <div className="help-priority-heading ux4g-gap-m"><span className="help-priority-icon ux4g-bg-primary-soft ux4g-text-primary ux4g-radius-m"><Icon>health_and_safety</Icon></span><div className="help-priority-copy ux4g-grid ux4g-gap-xs"><Text as="h2" scale="title-m" strong>Safety guidance</Text><Text scale="body-s">Flood and flash-flood guidance</Text></div></div>
        <Button variant="outline" size="m" icon="arrow_forward" onClick={() => onNavigate('prepare')}>Open safety guides</Button>
      </div></Card>
      <Card className="help-priority-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
        <div className="help-priority-heading ux4g-gap-m"><span className="help-priority-icon ux4g-bg-neutral-soft ux4g-text-neutral-secondary ux4g-radius-m"><Icon>home_pin</Icon></span><div className="help-priority-copy ux4g-grid ux4g-gap-xs"><Text as="h2" scale="title-m" strong>Safe locations</Text><Text scale="body-s">No verified shelters or routes are connected.</Text></div></div>
        <StatusTag tone="neutral">Status unknown</StatusTag>
        <Text scale="body-s">The map does not show verified shelters or safe routes. A mapped report is not a recommended or confirmed safe destination.</Text>
        <Button variant="quiet" size="m" icon="map" onClick={() => onNavigate('explore')}>View area map</Button>
      </div></Card>
    </section>

    <section className="help-report-link ux4g-bg-neutral-soft ux4g-radius-m ux4g-p-m ux4g-gap-m">
      <div className="help-priority-heading ux4g-gap-m"><span className="help-priority-icon ux4g-bg-neutral-elevated ux4g-text-primary ux4g-radius-m"><Icon>add_location_alt</Icon></span><div className="help-priority-copy ux4g-grid ux4g-gap-xs"><Text as="h2" scale="title-m" strong>Share a community observation</Text><Text scale="body-s">A report is not an emergency or rescue request.</Text></div></div>
      <Button size="m" icon="arrow_forward" onClick={() => onNavigate('report')}>Start a report</Button>
    </section>

    <section className="help-faq ux4g-grid ux4g-gap-s" aria-labelledby="help-faq-title"><Text as="h2" scale="heading-s" strong id="help-faq-title">About this prototype</Text>{helpItems.map((item) => <HelpAccordion item={item} key={item.title} />)}</section>

      <Card className="privacy-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="contact-name"><Icon>privacy_tip</Icon><Text as="h2" scale="heading-s" strong>Privacy and reporting</Text></div><Text scale="body-s">{dataMode === 'backend' ? 'Reports submitted in connected mode are stored by the JALDRISHTI API. The prototype has no account login; mapped locations are rounded before they are shown publicly.' : 'Reports and preferences are saved in this browser only. They are not sent to an authority.'} Photos are not uploaded in this prototype.</Text><Text scale="body-s">Avoid entering personal or sensitive information. A production privacy policy and retention rules have not been defined.</Text></div></Card>

    <section className="help-source-list" aria-labelledby="help-sources-title"><Text as="h2" scale="heading-s" strong id="help-sources-title">Official safety references</Text><ul>{guidanceSources.map((source) => <li key={source.url}><a className="ux4g-text-link-m" href={source.url} target="_blank" rel="noreferrer">{source.label}<Icon>open_in_new</Icon></a></li>)}</ul></section>
  </div>;
}

function HelpAccordion({ item }) {
  const [open, setOpen] = useState(false);
  return <section className="ux4g-accordion ux4g-accordion-arrow-right ux4g-accordion-bordered help-accordion">
    <div className="ux4g-accordion__item"><button type="button" className="ux4g-accordion__header" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{item.title}</button>{open && <div className="ux4g-accordion__body ux4g-grid ux4g-gap-s"><Text scale="body-s">{item.body}</Text></div>}</div>
  </section>;
}
