import {
  AlertOctagon, CheckCircle2, CircleDashed, CircleDot, CloudRain, Construction, Copy, Eye, HelpCircle, Inbox, Mountain, MoreHorizontal,
  Radio, ShieldCheck, ShieldQuestion, ShieldX, Siren, TrendingUp, Truck, Waves, Ban, Archive, Clock3, Send, CloudOff, Save, AlertTriangle, LifeBuoy,
} from 'lucide-react';

export const CATEGORIES = [
  { value: 'flooding', label: 'Flooding', short: 'Flood', icon: Waves, hint: 'Water covering land, roads or homes' },
  { value: 'flash-flood', label: 'Flash flood', short: 'Flash flood', icon: AlertOctagon, hint: 'Sudden, fast-rising water' },
  { value: 'rising-water', label: 'Rising river or stream', short: 'Rising water', icon: TrendingUp, hint: 'Water level noticeably higher' },
  { value: 'landslide', label: 'Landslide or debris', short: 'Landslide', icon: Mountain, hint: 'Slope failure, rockfall, mud' },
  { value: 'blocked-road', label: 'Blocked road', short: 'Road blocked', icon: Ban, hint: 'Route impassable or unsafe' },
  { value: 'infrastructure', label: 'Damaged bridge or building', short: 'Infrastructure', icon: Construction, hint: 'Bridges, embankments, power, buildings' },
  { value: 'heavy-rainfall-impact', label: 'Heavy rain impact', short: 'Heavy rain', icon: CloudRain, hint: 'Drains overflowing, waterlogging' },
  { value: 'people-at-risk', label: 'People in danger', short: 'People at risk', icon: LifeBuoy, hint: 'Someone trapped, injured or cut off' },
  { value: 'other', label: 'Something else', short: 'Other', icon: MoreHorizontal, hint: 'Any other hazard' },
];
export const categoryOf = (value) => CATEGORIES.find((c) => c.value === value) ?? CATEGORIES.at(-1);

export const VERIFICATION = {
  unverified: { label: 'Awaiting review', tone: 'neutral', icon: CircleDashed, help: 'Received. No reviewer has assessed it yet.' },
  under_review: { label: 'Under review', tone: 'info', icon: Eye, help: 'An authority reviewer is checking this report.' },
  verified: { label: 'Verified', tone: 'success', icon: ShieldCheck, help: 'A human reviewer confirmed this observation.' },
  rejected: { label: 'Not confirmed', tone: 'neutral', icon: ShieldX, help: 'A reviewer could not confirm this observation.' },
  needs_more_information: { label: 'More info needed', tone: 'advisory', icon: ShieldQuestion, help: 'A reviewer needs more detail to assess it.' },
  duplicate: { label: 'Duplicate', tone: 'neutral', icon: Copy, help: 'Linked to an earlier report of the same event.' },
};

export const OPERATIONAL = {
  new: { label: 'New', tone: 'neutral', icon: Inbox, help: 'Not yet acknowledged by an authority.' },
  acknowledged: { label: 'Acknowledged', tone: 'info', icon: CheckCircle2, help: 'Seen by the responsible authority.' },
  monitoring: { label: 'Monitoring', tone: 'advisory', icon: Radio, help: 'Authorities are watching the situation.' },
  response_initiated: { label: 'Response under way', tone: 'warning', icon: Truck, help: 'A response has been started.' },
  resolved: { label: 'Resolved', tone: 'success', icon: CheckCircle2, help: 'The situation has been dealt with.' },
  closed: { label: 'Closed', tone: 'neutral', icon: Archive, help: 'No further action planned.' },
};

/** Mirrors backend/app/services/reports.py TRANSITIONS so the UI only offers valid moves. */
export const TRANSITIONS = {
  verification: { unverified: ['under_review'], under_review: ['verified', 'rejected', 'needs_more_information', 'duplicate'], needs_more_information: ['under_review', 'rejected'], duplicate: ['under_review'], verified: ['under_review'], rejected: ['under_review'] },
  operational: { new: ['acknowledged', 'monitoring', 'response_initiated'], acknowledged: ['monitoring', 'response_initiated', 'closed'], monitoring: ['response_initiated', 'resolved', 'closed'], response_initiated: ['monitoring', 'resolved'], resolved: ['monitoring', 'closed'], closed: ['monitoring'] },
};

export const DELIVERY = {
  draft: { label: 'Draft', tone: 'neutral', icon: CircleDot },
  queued: { label: 'Waiting for connection', tone: 'advisory', icon: CloudOff },
  sending: { label: 'Sending…', tone: 'info', icon: Send },
  failed: { label: 'Not sent yet', tone: 'warning', icon: AlertTriangle },
  saved_local: { label: 'Saved on this device', tone: 'neutral', icon: Save },
  received: { label: 'Received by server', tone: 'success', icon: CheckCircle2 },
};

export const SEVERITY = [
  { value: 'low', label: 'Minor', tone: 'info' },
  { value: 'moderate', label: 'Serious', tone: 'warning' },
  { value: 'high', label: 'Dangerous', tone: 'critical' },
  { value: 'unknown', label: 'Not sure', tone: 'neutral' },
];

export const REGIONS = [
  { value: 'chamoli', label: 'Chamoli', region: 'Uttarakhand', country: 'IN', center: [30.4, 79.32], zoom: 9, bounds: { west: 78.9, south: 29.9, east: 80.2, north: 31.1 } },
  { value: 'dhemaji', label: 'Dhemaji', region: 'Assam', country: 'IN', center: [27.48, 94.58], zoom: 9, bounds: { west: 93.9, south: 27.1, east: 95.6, north: 27.95 } },
  { value: 'sindhupalchok', label: 'Sindhupalchok', region: 'Bagmati, Nepal', country: 'NP', center: [27.95, 85.69], zoom: 9, bounds: { west: 85.3, south: 27.55, east: 86.1, north: 28.3 } },
];
export const regionOf = (value) => REGIONS.find((r) => r.value === value) ?? REGIONS[0];

export const misc = { Siren, Clock3, HelpCircle };

export function parseUtc(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
}

const rtf = typeof Intl !== 'undefined' ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;
export function timeAgo(value) {
  const date = parseUtc(value);
  if (!date || Number.isNaN(date.getTime())) return 'Unknown time';
  const seconds = (date.getTime() - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  return 'just now';
}
export function formatDateTime(value, opts = {}) {
  const date = parseUtc(value);
  if (!date) return '—';
  return date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...opts });
}
export function formatTime(value) {
  const date = parseUtc(value);
  return date ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—';
}
