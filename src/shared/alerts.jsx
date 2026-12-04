import React from 'react';
import { AlertTriangle, CloudRain, Droplets, Info, Mountain, Route, ShieldAlert, Waves } from 'lucide-react';
import { timeAgo } from './domain.js';

/* District alerts: written by a named official in the console, shown to everyone in that district.
   One visual language for both apps, so the official sees exactly what the public will see. */

export const ALERT_LEVEL = {
  advisory: { label: 'Advisory', tone: 'advisory', icon: Info, help: 'Be aware. No immediate danger expected.' },
  watch: { label: 'Watch', tone: 'warning', icon: AlertTriangle, help: 'Be prepared to act. Conditions may become dangerous.' },
  warning: { label: 'Warning', tone: 'critical', icon: ShieldAlert, help: 'Act now. Danger is expected or happening.' },
};
export const ALERT_KIND = {
  flood: { label: 'Flood', icon: Waves }, 'flash-flood': { label: 'Flash flood', icon: Droplets }, landslide: { label: 'Landslide', icon: Mountain },
  'heavy-rain': { label: 'Heavy rain', icon: CloudRain }, evacuation: { label: 'Evacuation', icon: Route }, other: { label: 'Other', icon: Info },
};

export const ALERT_TEMPLATES = [
  { id: 'rain-watch', label: 'Heavy rain watch', severity: 'watch', category: 'heavy-rain', valid_hours: 12, title: 'Heavy rain watch for {d}',
    description: 'Very heavy rain is likely in {d} over the next 12 hours. Streams can rise quickly after dark.',
    actions: ['Avoid river paths, causeways and hill roads after dark', 'Keep phones charged and a torch ready', 'Report rising water or slope cracks in JALDRISHTI'] },
  { id: 'flash-flood', label: 'Flash flood warning', severity: 'warning', category: 'flash-flood', valid_hours: 6, title: 'Flash flood warning: move away from rivers',
    description: 'Water levels are rising fast in rivers and streams in {d}. A flash flood may reach low-lying areas within the hour.',
    actions: ['Move to higher ground now', 'Do not cross moving water on foot or by vehicle', 'Help elderly neighbours and children move first', 'Call 112 if anyone is trapped'] },
  { id: 'landslide', label: 'Landslide advisory', severity: 'advisory', category: 'landslide', valid_hours: 24, title: 'Landslide advisory for hill roads in {d}',
    description: 'Recent rain has loosened slopes along several hill roads in {d}. Rockfall is possible.',
    actions: ['Travel only in daylight', 'Watch for falling stones and cracks above the road', 'Follow police instructions at closed stretches'] },
  { id: 'evacuation', label: 'Evacuation advisory', severity: 'warning', category: 'evacuation', valid_hours: 12, title: 'Evacuation advisory: riverside settlements in {d}',
    description: 'District officials advise people living along the riverbank in {d} to move to the nearest relief camp or higher ground.',
    actions: ['Take your go-bag, documents and medicines', 'Switch off electricity and gas before leaving', 'Go to the nearest relief camp or a relative on higher ground'] },
];
export const fillTemplate = (t, district) => ({ ...t, title: t.title.replaceAll('{d}', district), description: t.description.replaceAll('{d}', district), district });

export function AlertNotice({ alert, compact = false, onOpen }) {
  const L = ALERT_LEVEL[alert.severity] ?? ALERT_LEVEL.advisory;
  const K = ALERT_KIND[alert.category] ?? ALERT_KIND.other;
  const Body = onOpen ? 'button' : 'div';
  return <Body type={onOpen ? 'button' : undefined} className={`alert-notice tone-${L.tone}${compact ? ' is-compact' : ''}`} onClick={onOpen}>
    <div className="alert-notice-band"><L.icon aria-hidden="true" /><span>{L.label} · {K.label}</span><span className="grow" />{alert.demo && <span className="alert-demo">Demo</span>}</div>
    <div className="alert-notice-body">
      <span className="alert-notice-title">{alert.title}</span>
      {!compact && <p className="alert-notice-text">{alert.description}</p>}
      {!compact && alert.actions?.length > 0 && <ul className="alert-notice-actions">{alert.actions.map((a) => <li key={a}>{a}</li>)}</ul>}
      <span className="alert-notice-meta">From {alert.issuer ?? 'district officials'} via JALDRISHTI · {alert.issued_at ? timeAgo(alert.issued_at) : 'now'}{alert.valid_until ? ` · until ${new Date(alert.valid_until).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</span>
    </div>
  </Body>;
}
