import React, { useMemo, useState } from 'react';
import { Alert, SectionTitle, SelectField, Text } from '../../shared/components/Ui.jsx';
import ReportList from '../components/ReportList.jsx';
import { incidentCategories, reportStatuses } from '../data/mockData.js';

const typeOptions = [{ value: 'all', label: 'All incident types' }, ...incidentCategories.map((item) => ({ value: item.value, label: item.label }))];
const demoStatusOptions = [{ value: 'all', label: 'All demo statuses' }, ...Object.entries(reportStatuses).filter(([value]) => !value.startsWith('backend_')).map(([value, status]) => ({ value, label: status.label }))];
const backendStatusOptions = [
  { value: 'all', label: 'All review states' },
  { value: 'backend_received', label: 'Unverified · received' },
  { value: 'backend_under_review', label: 'Under review' },
  { value: 'backend_verified', label: 'Human verified' },
  { value: 'backend_rejected', label: 'Not verified' },
  { value: 'backend_needs_information', label: 'More information requested' },
  { value: 'backend_duplicate', label: 'Marked duplicate' },
];

export default function ReportsPage({ reports, onOpenReport, locationLabel, dataMode }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const statusOptions = dataMode === 'backend' ? backendStatusOptions : demoStatusOptions;
  const filtered = useMemo(() => reports.filter((item) => (typeFilter === 'all' || item.category === typeFilter) && (statusFilter === 'all' || item.status === statusFilter)), [reports, typeFilter, statusFilter]);

  return <div className="page-content ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Community intelligence" title="Community reports" description={dataMode === 'backend' ? `Reports received by the API for review. Selected area: ${locationLabel}.` : 'Sample reports help preview the feed and review patterns. They are not live or verified.'} />
    <Alert tone="info" icon="fact_check"><Text scale="body-s">Source and timestamp are visible on each entry. {dataMode === 'backend' ? 'Receipt confirms server persistence only; it does not mean an incident has been verified or responders notified.' : 'Verification labels in the sample data do not confirm real incidents.'}</Text></Alert>
    <div className="filter-row">
      <SelectField id="report-type-filter" label="Incident type" value={typeFilter} options={typeOptions} onChange={setTypeFilter} />
      <SelectField id="report-status-filter" label="Verification state" value={statusFilter} options={statusOptions} onChange={setStatusFilter} />
    </div>
    <div className="section-heading-row result-count"><Text scale="label-s">Showing {filtered.length} example report{filtered.length === 1 ? '' : 's'} for {locationLabel}</Text></div>
    <ReportList reports={filtered} onOpenReport={onOpenReport} />
  </div>;
}
