import React from 'react';
import { Button, Icon, IconButton, Text } from '../../shared/components/Ui.jsx';

const destinations = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'explore', label: 'Explore', icon: 'map' },
  { id: 'report', label: 'Report', icon: 'add_location_alt' },
  { id: 'prepare', label: 'Prepare', icon: 'health_and_safety' },
  { id: 'help', label: 'Help', icon: 'support_agent' },
];

export default function AppShell({ activeView, onNavigate, locationLabel, dataMode, children }) {
  return <div className="community-shell">
    <header className="ux4g-navbar ux4g-bg-neutral-elevated ux4g-bb-1 ux4g-border-neutral-subtle community-header">
      <div className="ux4g-navbar-wrap ux4g-grid ux4g-ai-center ux4g-gap-s ux4g-px-m ux4g-py-s community-header-inner">
        <Button variant="quiet" size="m" className="community-wordmark" type="button" onClick={() => onNavigate('home')} aria-label="Jaldrishti community home">
          <span className="wordmark-glyph ux4g-bg-primary-soft ux4g-text-primary ux4g-radius-m" aria-hidden="true"><Icon>water_drop</Icon></span>
          <span className="wordmark-copy ux4g-gap-2xs"><Text as="span" scale="label-l" strong>JALDRISHTI</Text><Text as="span" scale="label-s" className="wordmark-caption">COMMUNITY SAFETY</Text></span>
        </Button>
        <div className="header-location" aria-label={`Selected area: ${locationLabel}`}>
          <Icon>location_on</Icon><Text as="span" scale="label-m" strong>{locationLabel}</Text><span className="location-demo ux4g-text-neutral-secondary ux4g-label-s-strong">{dataMode === 'backend' ? 'AREA' : 'DEMO AREA'}</span>
        </div>
        <div className="header-actions">
          <Button variant="quiet" size="m" icon="chat" onClick={() => onNavigate('copilot')}>Co-Pilot</Button>
          <IconButton label="Settings" icon="settings" onClick={() => onNavigate('settings')} />
        </div>
      </div>
    </header>

    <nav className="desktop-navigation ux4g-ai-center ux4g-gap-s ux4g-px-m" aria-label="Community destinations">
      <PrimaryItems activeView={activeView} onNavigate={onNavigate} />
      <div className="desktop-secondary-links ux4g-gap-xs">
        <Button variant="quiet" size="m" icon="history" aria-current={activeView === 'activity' ? 'page' : undefined} onClick={() => onNavigate('activity')}>My reports</Button>
        <Button variant="quiet" size="m" onClick={() => onNavigate('intelligence')}>Community reports</Button>
      </div>
    </nav>

    <main id="main-content" className="community-main ux4g-px-m ux4g-pt-l ux4g-pb-3xl" tabIndex="-1">{children}</main>

    <nav className="mobile-navigation ux4g-bg-neutral-elevated ux4g-bt-1 ux4g-border-neutral-subtle ux4g-p-s" aria-label="Primary community destinations">
      <PrimaryItems activeView={activeView} onNavigate={onNavigate} mobile />
    </nav>
  </div>;
}

function PrimaryItems({ activeView, onNavigate, mobile = false }) {
  return <ul className={`primary-navigation-items ux4g-gap-xs ${mobile ? 'primary-navigation-mobile' : ''}`}>
    {destinations.map((item) => <li key={item.id}>
      <button type="button" className={`primary-nav-item ${activeView === item.id ? 'is-active ux4g-bg-primary-soft' : ''}`} aria-current={activeView === item.id ? 'page' : undefined} onClick={() => onNavigate(item.id)}>
        <Icon className={activeView === item.id ? 'ux4g-text-primary' : 'ux4g-text-neutral-secondary'}>{item.icon}</Icon><Text as="span" scale="label-s" className={activeView === item.id ? 'ux4g-text-primary' : 'ux4g-text-neutral-secondary'}>{item.label}</Text>
      </button>
    </li>)}
  </ul>;
}
