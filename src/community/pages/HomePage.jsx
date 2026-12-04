import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, Icon, SectionTitle, SelectField, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { getForecast } from '../../shared/api/client.js';
import ReportList from '../components/ReportList.jsx';
import { alertScenarios, demoLocations } from '../data/mockData.js';
import { regions } from '../data/regions.js';

const alertOptions = [
  { value: 'normal', label: 'No alert scenario' },
  { value: 'advisory', label: 'Advisory · demo' },
  { value: 'warning', label: 'Warning · demo' },
  { value: 'critical', label: 'Critical · demo' },
];

const informationOptions = [
  { value: 'unavailable', label: 'Unavailable · live source' },
  { value: 'fresh', label: 'Fresh · demo state' },
  { value: 'stale', label: 'Delayed · demo state' },
  { value: 'incomplete', label: 'Incomplete coverage · demo state' },
];

const informationLabels = {
  unavailable: 'Live source unavailable',
  fresh: 'Fresh sample data',
  stale: 'Delayed sample data',
  incomplete: 'Incomplete sample coverage',
};

export default function HomePage({ onNavigate, onOpenReport, location, locationLabel, onSetLocation, alertLevel, setAlertLevel, informationState, setInformationState, reports, dataMode, backendStatus }) {
  const [demoPanelOpen, setDemoPanelOpen] = useState(false);
  const [sourceDetailsOpen, setSourceDetailsOpen] = useState(false);
  const scenario = alertScenarios[alertLevel] ?? alertScenarios.normal;
  const hasScenario = alertLevel !== 'normal';
  const tone = hasScenario ? scenario.severity === 'error' ? 'error' : 'warning' : 'neutral';

  let situationTitle = scenario.title;
  let situationMessage = scenario.message;
  if (!hasScenario) {
    const stateCopy = {
      unavailable: ['Current alert status unavailable', 'Live alert sources are not connected in this prototype. This is not an all-clear. Check current guidance from local authorities.'],
      fresh: ['No active alert in this demo state', 'This sample represents a source check with no listed alert. An absence of alerts does not guarantee safety.'],
      stale: ['Current alert status is uncertain', 'The latest sample is delayed. A current alert status cannot be confirmed from this information.'],
      incomplete: ['Coverage is incomplete', 'This sample does not include complete source coverage for the selected area.'],
    }[informationState];
    [situationTitle, situationMessage] = stateCopy;
  }

  return <div className="page-content home-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Community safety" title="Your area, at a glance" description={`Flood and flash-flood information for ${locationLabel}.`} action={<Button variant="quiet" size="m" icon="history" onClick={() => onNavigate('activity')}>My reports</Button>} />

    <div className="home-location-row ux4g-gap-s">
      <SelectField id="home-location" label="Selected area" value={location} options={demoLocations} onChange={onSetLocation} />
      <span className="freshness-note"><Icon>my_location</Icon><Text as="span" scale="label-s">Area preference · not GPS</Text></span>
    </div>

    <div className="home-overview-grid">
    <section className="situation-section" aria-labelledby="situation-title">
      <div className="section-heading-row">
        <div><Text as="p" scale="label-s" className="section-eyebrow">Current situation</Text><Text as="p" scale="body-xs">Hazard information and source freshness are shown separately.</Text></div>
        <StatusTag tone="neutral">{informationLabels[informationState]}</StatusTag>
      </div>
      <Card className={`situation-card situation-${alertLevel}`}>
        <div className="ux4g-card-body situation-card-body ux4g-grid ux4g-gap-m">
          <div className="situation-heading ux4g-gap-s">
            <span className="situation-heading-icon ux4g-bg-neutral-soft ux4g-text-primary ux4g-radius-m"><Icon>{hasScenario ? (alertLevel === 'critical' ? 'warning' : 'water_drop') : informationState === 'fresh' ? 'fact_check' : 'info'}</Icon></span>
            <div className="situation-copy ux4g-gap-xs">
              <div className="situation-labels ux4g-gap-s">
                <Text as="p" scale="label-s" className="section-eyebrow">{hasScenario ? 'SIMULATED HAZARD STATE' : 'ALERT STATUS'}</Text>
                {hasScenario && <StatusTag tone={tone}>{scenario.label}</StatusTag>}
              </div>
              <Text as="h2" scale="heading-m" strong id="situation-title">{situationTitle}</Text>
            </div>
          </div>
          <Text scale="body-m" className="situation-message">{situationMessage}</Text>
          <section className="situation-source-details ux4g-accordion ux4g-accordion-arrow-right ux4g-accordion-bordered">
            <button className="ux4g-accordion__header" type="button" aria-expanded={sourceDetailsOpen} aria-controls="situation-source-panel" onClick={() => setSourceDetailsOpen((open) => !open)}>
              <span className="situation-source-trigger"><Icon>info</Icon>Source and area details</span>
            </button>
            {sourceDetailsOpen && <div id="situation-source-panel" className="ux4g-accordion__body">
              <div className="situation-source ux4g-bg-neutral-soft ux4g-radius-s ux4g-p-m ux4g-gap-s">
                <div className="ux4g-grid ux4g-gap-2xs"><Text as="span" scale="label-s">Source</Text><Text as="span" scale="body-s">{hasScenario ? 'Sample scenario only' : informationState === 'fresh' ? 'Fresh sample state' : 'No live source connected'}</Text></div>
                <div className="ux4g-grid ux4g-gap-2xs"><Text as="span" scale="label-s">Selected area</Text><Text as="span" scale="body-s">{locationLabel} · area preference</Text></div>
                <Text scale="label-s" className="situation-source-note">The backend currently stores community reports only; it does not issue or monitor official alerts.</Text>
              </div>
            </div>}
          </section>
          <div className="situation-actions ux4g-gap-s">
            <Button size="m" icon="add_location_alt" onClick={() => onNavigate('report')}>Report what you see</Button>
            <Button variant="outline" size="m" icon="support_agent" onClick={() => onNavigate('help')}>Get help</Button>
            {hasScenario
              ? <Button variant="quiet" size="m" icon="arrow_forward" onClick={() => onNavigate('alert-detail')}>View alert details</Button>
              : <Button variant="quiet" size="m" icon="health_and_safety" onClick={() => onNavigate('prepare')}>Safety guidance</Button>}
          </div>
        </div>
      </Card>
    </section>

      <ForecastOutlook location={location} dataMode={dataMode} />
    </div>

    <section className="home-shortcuts" aria-label="Community tools">
      <QuickAction icon="map" title="Explore the map" description="View mapped reports and model forecasts." onClick={() => onNavigate('explore')} action="Open map" />
      <QuickAction icon="checklist" title="Prepare" description="Save practical flood safety guidance." onClick={() => onNavigate('prepare')} action="View guidance" />
      <QuickAction icon="history" title="My reports" description="Follow reports submitted from this device." onClick={() => onNavigate('activity')} action="View activity" />
    </section>

    <section className="recent-reports-section ux4g-grid ux4g-gap-m" aria-labelledby="recent-reports-title">
      <div className="section-heading-row"><div><Text as="h2" scale="heading-s" strong id="recent-reports-title">Community observations</Text><Text scale="body-xs">{dataMode === 'backend' ? backendStatus === 'connected' ? 'Backend reports · verification shown separately' : 'Backend reports are currently unavailable' : 'Illustrative examples · not live or verified'}</Text></div><Button variant="quiet" size="m" icon="arrow_forward" onClick={() => onNavigate('intelligence')}>Community feed</Button></div>
      <ReportList reports={reports} onOpenReport={onOpenReport} limit={2} />
    </section>

    <section className="demo-controls-section" aria-labelledby="demo-controls-title">
      <button className="demo-controls-toggle ux4g-accordion__header ux4g-border-neutral-subtle ux4g-p-m" type="button" aria-expanded={demoPanelOpen} aria-controls="demo-controls-panel" onClick={() => setDemoPanelOpen((open) => !open)}>
        <span className="ux4g-grid ux4g-gap-xs"><Text as="span" scale="label-l" strong id="demo-controls-title">Preview sample states</Text><Text as="span" scale="body-xs">For interface review only. Not current conditions.</Text></span><Icon>{demoPanelOpen ? 'expand_less' : 'expand_more'}</Icon>
      </button>
      {demoPanelOpen && <div className="demo-controls-panel ux4g-grid ux4g-gap-m ux4g-p-m" id="demo-controls-panel">
        <SelectField id="alert-state" label="Hazard state · demo" value={alertLevel} options={alertOptions} onChange={setAlertLevel} />
        <SelectField id="information-state" label="Information freshness · demo" value={informationState} options={informationOptions} onChange={setInformationState} />
      </div>}
    </section>
  </div>;
}

function QuickAction({ icon, title, description, onClick, action }) {
  return <Card className="home-shortcut-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-s">
    <span className="quick-action-icon ux4g-bg-primary-soft ux4g-text-primary ux4g-radius-m"><Icon>{icon}</Icon></span>
    <Text as="h2" scale="title-s" strong>{title}</Text>
    <Text scale="body-s">{description}</Text>
    <Button variant="quiet" size="m" icon="arrow_forward" onClick={onClick}>{action}</Button>
  </div></Card>;
}

function ForecastOutlook({ location, dataMode }) {
  const [observations, setObservations] = useState([]);
  const [state, setState] = useState(dataMode === 'backend' ? 'loading' : 'unavailable');
  const region = regions[location] ?? regions.uttarakhand;

  useEffect(() => {
    if (dataMode !== 'backend') {
      setObservations([]);
      setState('unavailable');
      return undefined;
    }
    let active = true;
    setState('loading');
    getForecast(region.bounds).then((result) => {
      if (!active) return;
      setObservations(result.data ?? []);
      setState(result.data?.length ? 'available' : 'empty');
    }).catch(() => {
      if (active) {
        setObservations([]);
        setState('unavailable');
      }
    });
    return () => { active = false; };
  }, [dataMode, region]);

  const outlook = useMemo(() => {
    const now = Date.now();
    const future = observations.filter((row) => new Date(row.observation_time).getTime() >= now - 30 * 60 * 1000).sort((a, b) => new Date(a.observation_time) - new Date(b.observation_time)).slice(0, 24);
    if (!future.length) return null;
    const values = future.map((row) => Number(row.value));
    const total = values.reduce((sum, value) => sum + value, 0);
    const peak = Math.max(...values);
    const max = Math.max(peak, 0.5);
    const points = values.map((value, index) => {
      const x = values.length === 1 ? 180 : 8 + index * 344 / (values.length - 1);
      const y = 94 - (value / max) * 68;
      return `${x},${y}`;
    });
    return { future, total, peak, path: `M ${points.join(' L ')}`, area: `M ${points[0]} L ${points.join(' L ')} L 352,104 L 8,104 Z` };
  }, [observations]);

  return <Card className="forecast-outlook-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
    <div className="section-heading-row"><div><Text as="h2" scale="heading-s" strong>Rainfall outlook</Text><Text scale="body-xs">Hourly weather-model forecast · next 24 hours</Text></div><StatusTag tone={state === 'available' ? 'info' : 'neutral'}>{state === 'available' ? 'Forecast' : state === 'loading' ? 'Loading' : 'Unavailable'}</StatusTag></div>
    {outlook ? <>
      <div className="forecast-summary"><span><Text as="span" scale="heading-l" strong>{outlook.total.toFixed(1)}</Text><Text as="span" scale="label-s">mm forecast</Text></span><span><Text as="span" scale="title-m" strong>{outlook.peak.toFixed(1)} mm</Text><Text as="span" scale="label-s">highest hour</Text></span></div>
      <figure className="forecast-chart-wrap">
        <svg className="forecast-chart" viewBox="0 0 360 116" role="img" aria-labelledby="rainfall-chart-title rainfall-chart-desc" preserveAspectRatio="none">
          <title id="rainfall-chart-title">Hourly rainfall forecast for the next 24 hours</title>
          <desc id="rainfall-chart-desc">An hourly precipitation model forecast, measured in millimetres, for {region.label}.</desc>
          <path className="forecast-grid-line" d="M 8 26 H 352 M 8 64 H 352 M 8 104 H 352" />
          <path className="forecast-chart-area" d={outlook.area} />
          <path className="forecast-chart-line" d={outlook.path} />
        </svg>
        <figcaption><Text as="span" scale="label-s">Next hour</Text><Text as="span" scale="label-s">12 hours</Text><Text as="span" scale="label-s">24 hours</Text></figcaption>
      </figure>
      <div className="forecast-footnote"><Icon>info</Icon><Text scale="label-s">Open-Meteo model forecast · {outlook.future[0].freshness ? `freshness ${outlook.future[0].freshness}` : 'source freshness unavailable'}. This is not a rain-gauge observation.</Text></div>
    </> : <div className="forecast-empty ux4g-bg-neutral-soft ux4g-radius-m ux4g-p-m">
      <Icon>{state === 'loading' ? 'hourglass_empty' : 'cloud_off'}</Icon>
      <Text scale="body-s">{state === 'loading' ? 'Checking forecast coverage for this area…' : 'No model forecast is stored for this area yet.'}</Text>
    </div>}
    <div className="river-gauge-note"><Icon>water</Icon><Text scale="label-s">River-gauge observations are not connected.</Text></div>
  </div></Card>;
}
