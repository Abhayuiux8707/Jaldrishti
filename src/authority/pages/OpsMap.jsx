import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Card, Segmented } from '../../design/ui.jsx';
import { REGIONS, VERIFICATION, categoryOf, timeAgo } from '../../shared/domain.js';
import { opsReports } from '../../shared/api/client.js';
import { navigate } from '../../shared/router.js';
import MapView from '../../shared/map/MapView.jsx';
import { Circle, Tooltip } from 'react-leaflet';
import { Sparkles } from 'lucide-react';
import { findHotspots } from '../../shared/ai/hotspots.js';
import { reportMarkers } from './Overview.jsx';
import { StateBadge } from './Queue.jsx';
import { useNewReportTick } from '../LiveAlerts.jsx';
import { LayerLegend, OW_LAYERS, owOverlay, useWeatherConfigured } from '../../shared/weather/live.jsx';

export default function OpsMap({ ctx }) {
  const tick = useNewReportTick();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('all');
  const [region, setRegion] = useState('all');
  const [selected, setSelected] = useState(null);
  useEffect(() => { opsReports().then((r) => setRows(r.data)).catch(() => {}); }, [tick]);
  const shown = useMemo(() => rows.filter((r) => r.latitude != null && (filter === 'all' || (filter === 'review' ? ['unverified', 'under_review', 'needs_more_information'].includes(r.verification_state) : r.verification_state === 'verified'))), [rows, filter]);
  const reg = REGIONS.find((r) => r.value === region);
  const sel = rows.find((r) => r.id === selected);
  const [showHot, setShowHot] = useState(true);
  const wxOk = useWeatherConfigured();
  const [wx, setWx] = useState('off');
  const hotspots = useMemo(() => findHotspots(shown.map((r) => ({ lat: r.latitude, lon: r.longitude, id: r.id })), { epsKm: 30, minPoints: 3 }), [shown]);
  const hotLayer = showHot ? hotspots.map((h) => <Circle key={h.id} center={[h.lat, h.lon]} radius={(h.radiusKm + 2) * 1000} pathOptions={{ color: '#7c3aed', weight: 2, dashArray: '6 6', fillColor: '#7c3aed', fillOpacity: 0.08 }}><Tooltip permanent direction="center" className="hotspot-tip"><span className="hotspot-label">{h.members.length} reports</span></Tooltip></Circle>) : null;
  return <div className="o-content">
    <div className="row between wrap gap-3">
      <Segmented label="Area" value={region} onChange={setRegion} options={[{ value: 'all', label: 'All areas' }, ...REGIONS.map((r) => ({ value: r.value, label: r.label }))]} />
      <button type="button" className="chip" aria-pressed={showHot} onClick={() => setShowHot((v) => !v)}><Sparkles aria-hidden="true" />Hotspots · {hotspots.length} (3+ reports within 30 km)</button>
      {wxOk && <Segmented label="Weather layer" value={wx} onChange={setWx} options={[{ value: 'off', label: 'No weather' }, ...OW_LAYERS.slice(0, 3).map((l) => ({ value: l.value, label: l.label }))]} />}
      <Segmented label="Filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'review', label: 'Needs review' }, { value: 'verified', label: 'Verified' }]} />
    </div>
    <Card style={{ overflow: 'hidden', position: 'relative' }}>
      <MapView height="calc(100dvh - 220px)" theme={ctx.theme} markers={reportMarkers(shown, selected)} onMarkerClick={setSelected}
        flyTo={reg ? { center: reg.center, zoom: reg.zoom, token: region } : undefined} fitPoints={!reg ? shown.map((r) => [r.latitude, r.longitude]) : undefined} label="Operations map" inner={hotLayer} overlay={wxOk && wx !== 'off' ? owOverlay(wx, 0.8) : null} />
      {wxOk && wx !== 'off' && <div style={{ position: 'absolute', right: 12, bottom: 12, zIndex: 500 }}><LayerLegend layer={wx} /></div>}
      <div className="legend" style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 500, background: 'var(--surface)', padding: '8px 12px', borderRadius: 10, boxShadow: 'var(--shadow-md)' }}>
        {['unverified', 'under_review', 'verified', 'needs_more_information'].map((k) => <span key={k} className={`legend-item tone-${VERIFICATION[k].tone}`}><span className="dot" />{VERIFICATION[k].label}</span>)}
        <span className="t-xs t-muted">{shown.length} shown</span>
      </div>
      {sel && <Card pad style={{ position: 'absolute', right: 12, top: 12, zIndex: 500, width: 'min(320px, calc(100% - 24px))', boxShadow: 'var(--shadow-lg)' }}><div className="stack gap-2">
        <span className="t-strong">{categoryOf(sel.category).label}</span><span className="t-sm t-secondary">{sel.location_name} · {timeAgo(sel.created_at)}</span>
        <span className="row-wrap gap-1">{sel.source_type === 'demo' && <Badge tone="demo">Demo</Badge>}<StateBadge map={VERIFICATION} value={sel.verification_state} /></span>
        <div className="row gap-2"><button type="button" className="btn btn-sm btn-primary" onClick={() => navigate(`ops/queue/${sel.id}`)}>Open case</button><button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelected(null)}>Close</button></div>
      </div></Card>}
    </Card>
  </div>;
}
