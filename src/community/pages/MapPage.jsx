import React, { useEffect, useMemo, useState } from 'react';
import { CloudRain, Layers, LocateFixed, MapPin, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, IconButton, Segmented } from '../../design/ui.jsx';
import MapView from '../../shared/map/MapView.jsx';
import { getMapFeatures } from '../../shared/api/client.js';
import { REGIONS, VERIFICATION, categoryOf, timeAgo } from '../../shared/domain.js';
import { usePrefs } from '../../shared/prefs.jsx';
import { navigate } from '../../shared/router.js';
import { PageHead, StateBadges } from '../components/parts.jsx';

const rainColor = (mm) => (mm >= 30 ? '#d02b25' : mm >= 15 ? '#e06a00' : mm >= 5 ? '#1584a8' : '#66bdd6');

export default function MapPage({ region }) {
  const { resolvedTheme, set } = usePrefs();
  const [layers, setLayers] = useState({ reports: true, rain: true });
  const [data, setData] = useState({ status: 'loading', reports: [], rain: [] });
  const [selected, setSelected] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [locError, setLocError] = useState('');

  useEffect(() => {
    let live = true;
    setData((d) => ({ ...d, status: 'loading' })); setSelected(null);
    Promise.allSettled([getMapFeatures(region.bounds, 'community-reports'), getMapFeatures(region.bounds, 'environmental-forecasts', 1000)]).then(([rep, env]) => {
      if (!live) return;
      const reports = rep.status === 'fulfilled' ? rep.value.features : [];
      const now = Date.now();
      const cells = new Map();
      (env.status === 'fulfilled' ? env.value.features : []).filter((f) => f.properties.variable === 'precipitation').forEach((f) => {
        const t = new Date(f.properties.valid_at).getTime();
        if (t < now - 3600e3 || t > now + 24 * 3600e3) return;
        const key = f.geometry.coordinates.join(',');
        const cell = cells.get(key) ?? { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], total: 0, ingested: f.properties.ingested_at };
        cell.total += f.properties.value; cells.set(key, cell);
      });
      setData({ status: rep.status === 'rejected' ? 'error' : 'ready', reports, rain: [...cells.values()] });
    });
    return () => { live = false; };
  }, [region.value]); // eslint-disable-line react-hooks/exhaustive-deps

  const markers = useMemo(() => (layers.reports ? data.reports.map((f) => {
    const p = f.properties; const c = categoryOf(p.category); const v = VERIFICATION[p.verification_state] ?? VERIFICATION.unverified;
    return { id: f.id, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], Icon: c.icon, tone: v.tone === 'neutral' ? 'brand' : v.tone, demo: p.source_type === 'demo', selected: selected === f.id, label: `${c.label} · ${v.label}` };
  }) : []), [data.reports, layers.reports, selected]);
  const circles = layers.rain ? data.rain.map((c, i) => ({ id: `rain-${i}`, lat: c.lat, lon: c.lon, radius: 16 + Math.min(30, c.total), color: rainColor(c.total), opacity: 0.3, label: `Forecast ${c.total.toFixed(1)} mm in next 24 h (model)` })) : [];
  const sel = data.reports.find((f) => f.id === selected);

  function locate() {
    setLocError('');
    navigator.geolocation?.getCurrentPosition((p) => setFlyTo({ center: [p.coords.latitude, p.coords.longitude], zoom: 13, token: Date.now() }), () => setLocError('Location unavailable. Permission may be blocked.'), { timeout: 12000 });
  }

  return <div className="stack gap-5">
    <PageHead eyebrow="Explore" title="Map">Community reports and model rain forecasts for {region.label}. Locations on this public map are rounded to about 100 m.</PageHead>
    <div className="row-wrap gap-3 between">
      <Segmented label="Area" value={region.value} onChange={(v) => set({ region: v })} options={REGIONS.map((r) => ({ value: r.value, label: r.label }))} />
      <div className="row-wrap gap-2" role="group" aria-label="Map layers">
        <button type="button" className="chip" aria-pressed={layers.reports} onClick={() => setLayers((l) => ({ ...l, reports: !l.reports }))}><Users aria-hidden="true" />Reports</button>
        <button type="button" className="chip" aria-pressed={layers.rain} onClick={() => setLayers((l) => ({ ...l, rain: !l.rain }))}><CloudRain aria-hidden="true" />Rain forecast</button>
      </div>
    </div>
    <div className="map-page">
      <MapView bounds={region.bounds} markers={markers} circles={circles} onMarkerClick={setSelected} height="min(68vh, 640px)" theme={resolvedTheme} flyTo={flyTo} label={`Map of ${region.label}`}>
        <div className="map-overlay" style={{ top: 12, right: 12 }}><IconButton icon={LocateFixed} label="Show my location" outlined onClick={locate} /></div>
        <div className="map-overlay map-legend" style={{ left: 12, bottom: 28 }}>
          <div className="stack gap-2">
            <span className="t-strong row gap-1"><Layers size={14} aria-hidden="true" />Legend</span>
            <span className="row gap-2"><span className="dot tone-success" /> Verified report</span>
            <span className="row gap-2"><span className="dot tone-info" /> Under review</span>
            <span className="row gap-2"><span className="dot tone-brand" /> Awaiting review</span>
            <span className="row gap-2"><span style={{ width: 12, height: 12, borderRadius: '50%', background: '#1584a8', opacity: 0.5 }} /> Rain forecast (24 h)</span>
          </div>
        </div>
      </MapView>
      <aside className="stack gap-3">
        {locError && <Badge tone="warning">{locError}</Badge>}
        {sel ? <Card pad><div className="stack gap-3">
          <span className="t-eyebrow">Selected report</span>
          <h2 className="t-h4">{categoryOf(sel.properties.category).label}</h2>
          <StateBadges report={sel.properties} />
          <span className="t-sm t-muted">Reported {timeAgo(sel.properties.created_at)} · {sel.properties.report_number}</span>
          <Button variant="primary" onClick={() => navigate(`reports/${sel.id}`)}>View details</Button>
        </div></Card> : <Card pad><div className="stack gap-2"><span className="t-strong row gap-2"><MapPin size={16} aria-hidden="true" />Tap a pin for details</span><span className="t-sm t-muted">{data.status === 'loading' ? 'Loading map data…' : `${data.reports.length} report${data.reports.length === 1 ? '' : 's'} with a location · ${data.rain.length} forecast point${data.rain.length === 1 ? '' : 's'}`}</span></div></Card>}
        <Card className="side-panel">
          <div className="card-header"><h2 className="card-title">In this area</h2></div>
          {data.reports.length ? <div className="list" style={{ marginTop: 'var(--s-3)' }}>{data.reports.slice(0, 30).map((f) => { const c = categoryOf(f.properties.category); const v = VERIFICATION[f.properties.verification_state] ?? VERIFICATION.unverified; return <button type="button" key={f.id} className="list-item" aria-current={selected === f.id ? 'true' : undefined} onClick={() => { setSelected(f.id); setFlyTo({ center: [f.geometry.coordinates[1], f.geometry.coordinates[0]], zoom: 12, token: Date.now() }); }}>
            <span className={`avatar-icon sm tone-${v.tone}`}><c.icon aria-hidden="true" /></span>
            <span className="stack grow"><span className="t-sm t-strong">{c.short}</span><span className="t-xs t-muted">{v.label} · {timeAgo(f.properties.created_at)}</span></span>
          </button>; })}</div> : <EmptyState icon={MapPin} title="Nothing mapped yet">{data.status === 'error' ? 'The server could not be reached.' : 'Reports sent with GPS or a map pin appear here.'}</EmptyState>}
        </Card>
        {layers.rain && data.rain.length === 0 && data.status === 'ready' && <p className="t-xs t-muted">No rain forecast is loaded for this area. Missing data does not mean dry conditions.</p>}
      </aside>
    </div>
  </div>;
}
