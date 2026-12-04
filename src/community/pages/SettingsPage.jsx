import React from 'react';
import { Alert, Button, Card, Icon, SectionTitle, SelectField, Text } from '../../shared/components/Ui.jsx';
import { demoLocations } from '../data/mockData.js';

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi · हिन्दी' },
  { value: 'as', label: 'Assamese · অসমীয়া' },
  { value: 'ne', label: 'Nepali · नेपाली' },
];

const textSizeOptions = [
  { value: 'small', label: 'Small' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
];

export default function SettingsPage({ theme, setTheme, textSize, setTextSize, language, setLanguage, location, setLocation, onNavigate, dataMode = 'demo' }) {
  return <div className="page-content ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Settings & accessibility" title="Make this experience yours" description="Preferences are stored locally in this browser. Translation and live location are not connected." />
    <div className="settings-list">
      <Card className="setting-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="setting-heading"><Icon>language</Icon><div><Text as="h2" scale="title-s" strong>Language</Text><Text scale="body-xs">The selector saves a preference; prototype content remains in English.</Text></div></div><SelectField id="language-choice" label="Preferred language" value={language} options={languageOptions} onChange={setLanguage} /></div></Card>
      <Card className="setting-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="setting-heading"><Icon>format_size</Icon><div><Text as="h2" scale="title-s" strong>Text size</Text><Text scale="body-xs">Changes the UX4G text styles used throughout this prototype.</Text></div></div><SelectField id="text-size-choice" label="Text size" value={textSize} options={textSizeOptions} onChange={setTextSize} /></div></Card>
      <Card className="setting-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="setting-heading"><Icon>contrast</Icon><div><Text as="h2" scale="title-s" strong>Appearance</Text><Text scale="body-xs">Use UX4G’s built-in Light or Dark theme.</Text></div></div><div className="appearance-options" role="group" aria-label="Choose appearance">
        <Button variant={theme === 'light' ? 'primary' : 'outline'} size="m" icon="light_mode" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>Light</Button>
        <Button variant={theme === 'dark' ? 'primary' : 'outline'} size="m" icon="dark_mode" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>Dark</Button>
      </div></div></Card>
      <Card className="setting-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="setting-heading"><Icon>location_on</Icon><div><Text as="h2" scale="title-s" strong>Selected area</Text><Text scale="body-xs">A preference only. GPS and location services are not enabled.</Text></div></div><SelectField id="settings-location" label="Demo area" value={location} options={demoLocations} onChange={setLocation} /></div></Card>
    </div>
    <Alert tone="info" icon="accessibility_new"><Text scale="body-s">UX4G provides the interface typography, focus styling, and semantic color states. Use your browser’s zoom and operating-system accessibility settings as additional support.</Text></Alert>
    <Card className="privacy-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m"><div className="setting-heading"><Icon>privacy_tip</Icon><div><Text as="h2" scale="heading-s" strong>Privacy</Text><Text scale="body-s">{dataMode === 'backend' ? 'Reports submit to the JALDRISHTI API. There is no login or private account history yet.' : 'Report text, checklist state, and preferences remain in local browser storage. No server connection is active.'}</Text></div></div><Button variant="quiet" size="m" icon="arrow_forward" onClick={() => onNavigate('help')}>Read privacy details</Button></div></Card>
  </div>;
}
