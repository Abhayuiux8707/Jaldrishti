import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Icon, SectionTitle, Text } from '../../shared/components/Ui.jsx';
import { checklistItems, demoContacts, guidanceSources, safetyGuides } from '../data/mockData.js';
import { loadChecklist, loadSavedGuides, saveChecklist, saveSavedGuides } from '../state/reportStore.js';

export default function PreparePage() {
  const [hazard, setHazard] = useState('flood');
  const [phase, setPhase] = useState('before');
  const [checked, setChecked] = useState(loadChecklist);
  const [savedGuides, setSavedGuides] = useState(loadSavedGuides);
  const guide = safetyGuides[hazard];
  const completedCount = checklistItems.filter((item) => checked[item.id]).length;

  useEffect(() => { saveChecklist(checked); }, [checked]);

  function selectHazard(value) {
    setHazard(value);
    setPhase('before');
  }

  function toggleSavedGuide() {
    const exists = savedGuides.some((item) => item.hazard === hazard);
    const next = exists ? savedGuides.filter((item) => item.hazard !== hazard) : [...savedGuides, { hazard, savedAt: new Date().toLocaleString() }];
    setSavedGuides(next);
    saveSavedGuides(next);
  }

  return <div className="page-content prepare-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Safety & preparedness" title="A little preparation helps" description="Use this as a starting point. Always follow current local authority instructions." />
    <Alert tone="warning" icon="campaign"><Text scale="body-s">No live warnings or local emergency contacts are connected. This guidance does not replace official instructions.</Text></Alert>

    <div className="ux4g-tab ux4g-tab-underline ux4g-tab-m" aria-label="Choose a safety guide">
      <ul className="ux4g-tab-list ux4g-flex-wrap" role="tablist" aria-label="Choose a safety guide">
        {Object.entries(safetyGuides).map(([key, item]) => <li key={key} role="tab" tabIndex={hazard === key ? 0 : -1} aria-selected={hazard === key} className={`ux4g-tab-item ${hazard === key ? 'is-active' : ''}`} onClick={() => selectHazard(key)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectHazard(key); } }}>{item.label}</li>)}
      </ul>
    </div>

    <div className="safety-phase-tabs ux4g-tab ux4g-tab-underline ux4g-tab-m" aria-label="Choose when the safety guidance applies">
      <ul className="ux4g-tab-list ux4g-flex-wrap" role="tablist" aria-label="Guidance phase">
        {['before', 'during', 'after'].map((item) => <li key={item} role="tab" tabIndex={phase === item ? 0 : -1} aria-selected={phase === item} className={`ux4g-tab-item ${phase === item ? 'is-active' : ''}`} onClick={() => setPhase(item)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setPhase(item); } }}>{item[0].toUpperCase() + item.slice(1)}</li>)}
      </ul>
    </div>

    <Card className="guidance-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <div className="section-heading-row"><div><Text as="h2" scale="heading-s" strong>{guide.label}: {phase}</Text><Text scale="body-xs">General guidance · check official local sources</Text></div><Button variant="outline" size="m" icon={savedGuides.some((item) => item.hazard === hazard) ? 'bookmark' : 'bookmark_add'} onClick={toggleSavedGuide}>{savedGuides.some((item) => item.hazard === hazard) ? 'Saved' : 'Save guide'}</Button></div>
      <ul className="guidance-list">{guide[phase].map((item) => <li key={item}><Icon>check_circle</Icon><Text scale="body-m">{item}</Text></li>)}</ul>
    </div></Card>

    <section className="checklist-section" aria-labelledby="checklist-title">
      <div className="section-heading-row"><div><Text as="h2" scale="heading-s" strong id="checklist-title">Preparedness checklist</Text><Text scale="body-xs">Your selections save in this browser only.</Text></div><span className="checklist-progress"><Text as="span" scale="label-s">{completedCount} of {checklistItems.length} done</Text></span></div>
      <div className="checklist-items">{checklistItems.map((item) => <label key={item.id} className="ux4g-checkbox ux4g-checkbox-m checklist-item">
        <input className="ux4g-checkbox-input" type="checkbox" checked={Boolean(checked[item.id])} onChange={(event) => setChecked((current) => ({ ...current, [item.id]: event.target.checked }))} />
        <span className="ux4g-checkbox-control ux4g-border-neutral-strong"><span className="ux4g-checkmark" /></span><span className="ux4g-checkbox-content ux4g-d-flex ux4g-ai-center"><Text as="span" scale="body-s">{item.label}</Text></span>
      </label>)}</div>
    </section>

    <section className="contacts-section" aria-labelledby="contacts-title">
      <Text as="h2" scale="heading-s" strong id="contacts-title">Emergency contacts</Text>
      <Alert tone="info" icon="info"><Text scale="body-s">These are placeholders, not verified phone numbers. Check your local district emergency directory before relying on any contact.</Text></Alert>
      <div className="contact-accordion-list">{demoContacts.map((contact) => <ContactAccordion key={contact.name} contact={contact} />)}</div>
    </section>

    <section className="official-sources" aria-labelledby="sources-title">
      <Text as="h2" scale="heading-s" strong id="sources-title">Official reference links</Text>
      <ul>{guidanceSources.map((source) => <li key={source.url}><a className="ux4g-text-link-m" href={source.url} target="_blank" rel="noreferrer">{source.label}<Icon>open_in_new</Icon></a></li>)}</ul>
      <Text scale="label-s">Guidance adapted from public NDRF/NDMA material. Review locally before deployment.</Text>
    </section>
  </div>;
}

function ContactAccordion({ contact }) {
  const [open, setOpen] = useState(false);
  return <section className="ux4g-accordion ux4g-accordion-arrow-right ux4g-accordion-bordered contact-accordion">
    <div className="ux4g-accordion__item">
      <button className="ux4g-accordion__header" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{contact.name}</button>
      {open && <div className="ux4g-accordion__body ux4g-grid ux4g-gap-s"><Text scale="body-s">{contact.detail}</Text><Text scale="label-s" className="contact-placeholder-note">{contact.note}</Text></div>}
    </div>
  </section>;
}
