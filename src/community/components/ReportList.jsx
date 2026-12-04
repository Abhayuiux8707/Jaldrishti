import React from 'react';
import { Button, Card, Icon, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { incidentCategories, reportStatuses } from '../data/mockData.js';

export default function ReportList({ reports, onOpenReport, limit }) {
  const visible = limit ? reports.slice(0, limit) : reports;
  if (!visible.length) return <div className="empty-state"><Icon>inbox</Icon><Text as="h3" scale="heading-s" strong>No reports match these filters</Text><Text scale="body-s">Try another incident type or status.</Text></div>;

  return <div className="report-list">
    {visible.map((report) => {
      const category = incidentCategories.find((item) => item.value === report.category)?.label ?? 'Community report';
      const status = reportStatuses[report.status] ?? reportStatuses.draft;
      return <Card key={report.id} className="report-list-card">
        <div className="ux4g-card-body ux4g-grid ux4g-gap-m">
          <div className="report-card-topline"><div className="report-card-title"><Text as="h3" scale="title-s" strong>{category}</Text><StatusTag tone={status.tone}>{status.label}</StatusTag></div><Icon>chevron_right</Icon></div>
          <Text scale="body-s" className="report-location"><Icon>location_on</Icon>{report.location}</Text>
          <Text scale="body-s">{report.description}</Text>
          <div className="report-card-meta"><Text as="span" scale="label-s">{report.source ?? 'Sample community report'}</Text><Text as="span" scale="label-s">{report.updated ?? report.createdAtLabel ?? 'Example timestamp'}</Text></div>
          <Button variant="quiet" size="m" icon="arrow_forward" className="ux4g-as-start" onClick={() => onOpenReport(report.id)}>View report details</Button>
        </div>
      </Card>;
    })}
  </div>;
}
