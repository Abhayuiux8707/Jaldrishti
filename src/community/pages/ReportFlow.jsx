import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Field, Icon, SectionTitle, Text } from '../../shared/components/Ui.jsx';
import { incidentCategories } from '../data/mockData.js';

export default function ReportFlow({ onSubmit, locationLabel, initialLocation = '', dataMode = 'demo' }) {
  const [step, setStep] = useState('report');
  const [category, setCategory] = useState('');
  const [reportLocation, setReportLocation] = useState(initialLocation);
  const [locationChoice, setLocationChoice] = useState(initialLocation ? 'map' : '');
  const [description, setDescription] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [error, setError] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialLocation) {
      setReportLocation(initialLocation);
      setLocationChoice('map');
    }
  }, [initialLocation]);

  const chosenCategory = incidentCategories.find((item) => item.value === category);
  const locationLabelForReview = locationChoice === 'unknown'
    ? 'Location not specified'
    : locationChoice === 'approximate'
      ? `${reportLocation} · approximate selected area`
      : reportLocation;

  function chooseApproximateArea() {
    setReportLocation(locationLabel);
    setLocationChoice('approximate');
    setError('');
  }

  function chooseUnknownLocation() {
    setReportLocation('Location not specified');
    setLocationChoice('unknown');
    setError('');
  }

  function updateManualLocation(value) {
    setReportLocation(value);
    setLocationChoice(value.trim() ? 'manual' : '');
    setError('');
  }

  function reviewReport(event) {
    event.preventDefault();
    if (!category) { setError('Choose the closest incident type to continue.'); return; }
    if (!locationChoice || (locationChoice !== 'unknown' && !reportLocation.trim())) {
      setError('Choose the selected area, enter a nearby place, or mark the location as unknown.');
      return;
    }
    setError('');
    setStep('review');
  }

  async function saveReport() {
    setSubmitting(true);
    setError('');
    const now = new Date();
    const time = now.toLocaleString();
    try {
      await onSubmit({
        id: `local-${now.getTime()}-${Math.random().toString(16).slice(2, 8)}`,
        category,
        location: locationLabelForReview,
        locationPrecision: locationChoice,
        description: description.trim() || 'No description added.',
        photoName,
        status: 'saved_local',
        isLocal: true,
        source: 'Saved on this device · demo',
        updated: `Saved · ${time}`,
        createdAt: now.toISOString(),
        timeline: [{ status: 'saved_local', label: 'Saved on this device · demo', time }],
      });
    } catch (failure) {
      setError(failure.message || 'The report could not be saved. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="page-content report-flow-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Community report" title={step === 'report' ? 'Report what you see' : 'Check before saving'} description={step === 'report' ? 'Choose an incident and where you saw it. Details are optional.' : 'This prototype keeps the report in this browser. It does not send it to responders.'} />

    <div className="ux4g-stepper ux4g-stepper-horizontal ux4g-stepper-left" aria-label={step === 'report' ? 'Step 1 of 2: report' : 'Step 2 of 2: review'}>
      <div className={`ux4g-stepper-step ${step === 'report' ? 'active' : 'completed'}`}>
        <div className="ux4g-stepper-head"><span className="ux4g-stepper-head-icon ux4g-bg-primary-soft ux4g-text-primary">1</span><span className="ux4g-label-m-default">Report basics</span></div>
      </div>
      <div className={`ux4g-stepper-step ${step === 'review' ? 'active' : ''}`} aria-current={step === 'review' ? 'step' : undefined}>
        <div className="ux4g-stepper-head"><span className="ux4g-stepper-head-icon ux4g-bg-neutral-soft ux4g-text-neutral-secondary">2</span><span className="ux4g-label-m-default">Review</span></div>
      </div>
    </div>

    <div className="ux4g-bg-neutral-soft ux4g-radius-m ux4g-p-m ux4g-d-flex ux4g-ai-start ux4g-gap-s" role="note"><Icon className="ux4g-text-primary">info</Icon><Text scale="body-s">This is a community observation, not a rescue request. {dataMode === 'backend' ? 'Submitting sends the report to the JALDRISHTI API. Receipt does not mean it is verified or that responders are notified.' : 'Reports in this prototype are stored in this browser only; no authority receives them.'}</Text></div>

    {step === 'report' ? <form className="report-quick-form ux4g-grid ux4g-gap-l" onSubmit={reviewReport} noValidate>
      <fieldset className="category-fieldset" aria-describedby={error ? 'report-form-error' : undefined}>
        <legend><Text as="span" scale="heading-s" strong>What are you seeing?</Text></legend>
        <Text scale="body-s">Flood and flash-flood observations are the focus. Related road or slope hazards can also be reported.</Text>
        <div className="category-grid">
          {incidentCategories.map((item) => <label className={`incident-choice ux4g-d-flex ux4g-ai-center ux4g-gap-s ux4g-b-1 ux4g-border-neutral-strong ux4g-radius-m ux4g-p-m ${category === item.value ? 'is-selected ux4g-border-primary ux4g-bg-primary-soft' : 'ux4g-bg-neutral-elevated'}`} key={item.value}>
            {/* ux4g-radio wraps only the control: the UX4G runtime cancels clicks elsewhere inside .ux4g-radio, which made the tile text unclickable. */}
            <span className="ux4g-radio ux4g-radio-m">
              <input className="ux4g-radio-input" type="radio" name="incident-category" value={item.value} checked={category === item.value} onChange={() => { setCategory(item.value); setError(''); }} />
              <span className="ux4g-radio-control ux4g-border-neutral-strong"><span className="ux4g-radiomark" /></span>
            </span>
            <span className="ux4g-d-flex ux4g-ai-center ux4g-gap-s"><Icon>{item.icon}</Icon><Text as="span" scale="label-m" strong={category === item.value}>{item.label}</Text></span>
          </label>)}
        </div>
      </fieldset>

      <section className="report-location-section ux4g-grid ux4g-gap-s" aria-labelledby="report-location-heading">
        <div className="ux4g-grid ux4g-gap-xs"><Text as="h2" scale="heading-s" strong id="report-location-heading">Where did you see it?</Text><Text scale="body-s">Use a nearby public place. You can continue if you are unsure.</Text></div>
        <div className="location-suggestions">
          <Button variant={locationChoice === 'approximate' ? 'primary' : 'outline'} size="m" type="button" icon="location_on" onClick={chooseApproximateArea}>Use selected area · approximate</Button>
          <Button variant={locationChoice === 'unknown' ? 'primary' : 'quiet'} size="m" type="button" icon="help_outline" onClick={chooseUnknownLocation}>Location not sure</Button>
        </div>
        <Field id="incident-location" label="Or enter a nearby place" hint="GPS is not connected. Do not include a private home address.">
          <div className="ux4g-input-container ux4g-input-m ux4g-input-default ux4g-border-neutral-strong ux4g-w-100"><Icon>search</Icon><input id="incident-location" type="search" value={locationChoice === 'unknown' ? '' : reportLocation} onChange={(event) => updateManualLocation(event.target.value)} placeholder="Village, bridge, road, or landmark" autoComplete="off" /></div>
        </Field>
        {locationChoice === 'map' && <Text scale="label-s" role="status"><Icon>place</Icon>Map marker selected · {reportLocation}</Text>}
        {locationChoice === 'unknown' && <Text scale="label-s" role="status"><Icon>info</Icon>Location will be recorded as unknown.</Text>}
      </section>

      <section className="report-optional-details ux4g-accordion ux4g-accordion-arrow-right ux4g-accordion-bordered">
        <div className="ux4g-accordion__item">
          <button type="button" className="ux4g-accordion__header" aria-expanded={detailsOpen} aria-controls="optional-report-details" onClick={() => setDetailsOpen((open) => !open)}>
            <span className="ux4g-grid ux4g-gap-xs"><Text as="span" scale="label-l" strong>Add details (optional)</Text><Text as="span" scale="body-xs">A short note or photo can add context.</Text></span>
          </button>
          {detailsOpen && <div className="ux4g-accordion__body ux4g-grid ux4g-gap-m" id="optional-report-details">
            <Field id="incident-description" label="Short description" hint="Avoid personal or identifying details.">
              <div className="ux4g-textarea ux4g-border-neutral-strong ux4g-w-100"><textarea id="incident-description" className="ux4g-textarea-input" rows="3" maxLength={280} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What else should your community know?" /><span className="ux4g-textarea-counter">{description.length} / 280</span></div>
            </Field>
            <Field id="incident-photo" label="Photo (optional)" hint={dataMode === 'backend' ? 'Secure media upload is not enabled; no photo will be sent.' : 'The selected filename stays in this browser; the photo is not uploaded.'}>
              <div className={`ux4g-upload ux4g-border-neutral-strong ${photoName ? 'ux4g-upload-state-uploaded' : 'ux4g-upload-state-default'}`}>
                <input key={photoInputKey} id="incident-photo" type="file" accept="image/*" disabled={dataMode === 'backend'} onChange={(event) => setPhotoName(event.target.files?.[0]?.name ?? '')} aria-label="Choose a photo" />
                <span>{photoName ? `Selected for this session: ${photoName}` : 'Choose a photo from this device'}</span>
              </div>
              {photoName && <Button variant="quiet" size="m" icon="close" type="button" onClick={() => { setPhotoName(''); setPhotoInputKey((key) => key + 1); }}>Remove photo</Button>}
            </Field>
            <Text scale="body-xs">Voice reporting is planned but not connected in this prototype.</Text>
          </div>}
        </div>
      </section>

      {error && <Alert tone="error" icon="error" id="report-form-error">{error}</Alert>}
      <div className="form-actions"><Button type="submit" size="m" icon="arrow_forward">Review report</Button></div>
    </form> : <div className="report-review-layout ux4g-grid ux4g-gap-m">
      <Card className="report-review-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
        <div className="review-field"><Text as="span" scale="label-s">Incident type</Text><Text scale="body-m" strong>{chosenCategory?.label}</Text></div>
        <div className="review-field"><Text as="span" scale="label-s">Location</Text><Text scale="body-m">{locationLabelForReview}</Text></div>
        <div className="review-field"><Text as="span" scale="label-s">Description</Text><Text scale="body-m">{description.trim() || 'No description added.'}</Text></div>
        <div className="review-field"><Text as="span" scale="label-s">Photo</Text><Text scale="body-m">{photoName || 'No photo attached'}</Text></div>
      </div></Card>
      <Alert tone={dataMode === 'backend' ? 'info' : 'warning'} icon={dataMode === 'backend' ? 'cloud_upload' : 'info'}><Text scale="body-s">{dataMode === 'backend' ? 'Submitting stores this report on the JALDRISHTI server. It does not verify the incident or notify responders.' : 'Saving keeps this community observation in your browser. It does not send a rescue request or notify response teams.'}</Text></Alert>
      {error && <Alert tone="error" icon="error" role="alert">{error}</Alert>}
      <div className="form-actions"><Button variant="outline" size="m" icon="arrow_back" onClick={() => setStep('report')} disabled={submitting}>Edit report</Button><Button size="m" icon={submitting ? 'hourglass_empty' : dataMode === 'backend' ? 'cloud_upload' : 'save'} onClick={saveReport} disabled={submitting}>{submitting ? 'Submitting…' : dataMode === 'backend' ? 'Submit report' : 'Save on this device'}</Button></div>
    </div>}
  </div>;
}
