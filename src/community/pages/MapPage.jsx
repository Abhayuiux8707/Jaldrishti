import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Rectangle, Tooltip, Marker } from 'react-leaflet';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ambulance, CloudRain, CloudSun, Flame, LifeBuoy, LocateFixed, MapPin, Mountain, Navigation, Pause, Phone, Play, Shield, Tent, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, IconButton, Segmented } from '../../design/ui.jsx';
import MapView from '../../shared/map/MapView.jsx';
import { getHelpPoints, getMapFeatures, getRainGrid } from '../../shared/api/client.js';
import { REGIONS, VERIFICATION, categoryOf, parseUtc, timeAgo } from '../../shared/domain.js';
import { usePrefs } from '../../shared/prefs.jsx';
import { navigate } from '../../shared/router.js';
import { PageHead, RAIN_LEGEND, StateBadges, rainColor } from '../components/parts.jsx';
import { LayerLegend, OW_LAYERS, SourceCompare, WeatherNowDetail, owOverlay, useWeatherConfigured } from '../../shared/weather/live.jsx';

/* Four purpose-built map views. Each picks a base map and layers for one question people actually ask. */
const MODES = [
  { value: 'now', label: 'What’s happening', icon: Users, basemap: 'streets', layers: { reports: true, rain: false, help: false } },
  { value: 'rain', label: 'Rain ahead', icon: CloudRain, basemap: 'terrain', layers: { reports: false, rain: true, help: false } },
  { value: 'help', label: 'Find help', icon: LifeBuoy, basemap: 'streets', layers: { reports: false, rain: false, help: true } },
  { value: 'live', label: 'Live weather', icon: CloudSun, basemap: 'satellite', layers: { reports: false, rain: false, help: false }, ow: 'clouds_new', needsOw: true },
  { value: 'slope', label: 'Hills & slopes', icon: Mountain, basemap: 'terrain', layers: { reports: true, rain: true, help: false }, filter: (c) => ['landslide', 'blocked-road'].includes(c) },
];
const HELP_KIND = { health: { label: 'Hospital / clinic', icon: Ambulance, color: '#e5484d' }, police: { label: 'Police', icon: Shield, color: '#2a6fdb' }, fire: { label: 'Fire station', icon: Flame, color: '#f08c00' }, shelter: { label: 'Shelter / assembly', icon: Tent, color: '#2fa36b' } };
const helpIcons = Object.fromEntries(Object.entries(HELP_KIND).map(([k, v]) => [k, L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: renderToStaticMarkup(<span className="help-pin" style={{ background: v.color }}><v.icon /></span>) })]));
const meIcon = L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<span style="display:block;width:18px;height:18px;border-radius:50%;background:#2a6fdb;border:3px solid #fff;box-shadow:0 0 0 6px rgb(42 111 219 / .25)"></span>' });
const km = (a, b) => { const R = 6371; const dLat = ((b[0] - a[0]) * Math.PI) / 180; const dLon = ((b[1] - a[1]) * Math.PI) / 180; const x = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const THUMB = { streets: 'linear-gradient(135deg,#f2efe9 40%,#aad3df 40% 55%,#f2efe9 55%), #f2efe9', terrain: 'linear-gradient(160deg,#c8dcb0,#e8d9b5 50%,#b9a37f)', satellite: 'linear-gradient(150deg,#2f4a2a,#56703f 50%,#384b5e)' };
const fill = (v) => { const c = rainColor(v); return c.startsWith('var') || c === 'transparent' ? '#9aa5b1' : c; };

export default function MapPage({ region }) {
  const { resolvedTheme, set } = usePrefs();
  const [mode, setMode] = useState('now');
  const preset = MODES.find((m) => m.value === mode);
  const [basemap, setBasemap] = useState(preset.basemap);
  const [layers, setLayers] = useState(preset.layers);
  const [reports, setReports] = useState({ status: 'loading', items: [] });
  const [grid, setGrid] = useState({ status: 'loading' });
  const [help, setHelp] = useState({ status: 'idle', points: [] });
  const [hour, setHour] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(null);
  const [me, setMe] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [locError, setLocError] = useState('');
  const timer = useRef(null);
  const owReady = useWeatherConfigured();
  const [owLayer, setOwLayer] = useState(null);

  useEffect(() => { setBasemap(preset.basemap); setLayers(preset.layers); setOwLayer(preset.ow ?? null); setSelected(null); setPlaying(false); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true; setSelected(null); setHour(0);
    setReports({ status: 'loading', items: [] }); setGrid({ status: 'loading' });
    getMapFeatures(region.bounds, 'community-reports').then((r) => live && setReports({ status: 'ready', items: r.features })).catch(() => live && setReports({ status: 'error', items: [] }));
    getRainGrid(region.bounds, 24).then((r) => live && setGrid({ status: r.data.cells.length ? 'ready' : 'empty', ...r.data })).catch(() => live && setGrid({ status: 'error' }));
    return () => { live = false; };
  }, [region.value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!layers.help) return undefined;
    let live = true; setHelp({ status: 'loading', points: [] });
    getHelpPoints(region.bounds).then((r) => live && setHelp({ status: 'ready', ...r })).catch(() => live && setHelp({ status: 'error', points: [] }));
    return () => { live = false; };
  }, [layers.help, region.value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing || grid.status !== 'ready') return undefined;
    timer.current = setInterval(() => setHour((h) => (h + 1) % grid.times.length), 700);
    return () => clearInterval(timer.current);
  }, [playing, grid]);

  const markers = useMemo(() => (layers.reports ? reports.items.filter((f) => !preset.filter || preset.filter(f.properties.category)).map((f) => {
    const p = f.properties; const c = categoryOf(p.category); const v = VERIFICATION[p.verification_state] ?? VERIFICATION.unverified;
    return { id: f.id, lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], Icon: c.icon, tone: v.tone === 'neutral' ? 'brand' : v.tone, demo: p.source_type === 'demo', selected: selected === f.id, label: `${c.label} · ${v.label}` };
  }) : []), [reports.items, layers.reports, selected, preset]);

  const cellSize = useMemo(() => {
    if (grid.status !== 'ready') return null;
    const n = Math.max(1, Math.round(Math.sqrt(grid.cells.length)));
    return { dLat: (region.bounds.north - region.bounds.south) / n, dLon: (region.bounds.east - region.bounds.west) / n };
  }, [grid, region]);
  const rainLayer = layers.rain && cellSize ? grid.cells.map((c, i) => { const v = c.values[hour]; return <Rectangle key={i} bounds={[[c.latitude - cellSize.dLat / 2, c.longitude - cellSize.dLon / 2], [c.latitude + cellSize.dLat / 2, c.longitude + cellSize.dLon / 2]]}
    pathOptions={{ stroke: false, fillColor: fill(v), fillOpacity: v == null || v < 0.1 ? 0.06 : 0.55 }}><Tooltip sticky>{v == null ? 'No forecast' : `${v} mm in this hour (model)`}</Tooltip></Rectangle>; }) : null;

  const helpSorted = useMemo(() => { const origin = me ?? region.center; return help.points.map((p) => ({ ...p, km: km(origin, [p.lat, p.lon]) })).sort((a, b) => a.km - b.km); }, [help.points, me, region.center]);
  const helpLayer = layers.help ? helpSorted.map((p) => <Marker key={p.id} position={[p.lat, p.lon]} icon={helpIcons[p.kind]}><Tooltip direction="top">{p.name ?? HELP_KIND[p.kind].label}</Tooltip></Marker>) : null;
  const meLayer = me ? <Marker position={me} icon={meIcon} /> : null;
  const omTotal = useMemo(() => {
    if (grid.status !== 'ready') return null;
    const [lat, lon] = region.center;
    const cell = grid.cells.reduce((b, c) => ((c.latitude - lat) ** 2 + (c.longitude - lon) ** 2 < (b.latitude - lat) ** 2 + (b.longitude - lon) ** 2 ? c : b));
    return Math.round(cell.values.slice(0, 24).reduce((t, v) => t + (v ?? 0), 0) * 10) / 10;
  }, [grid, region]);
  const sel = reports.items.find((f) => f.id === selected);
  const hourLabel = grid.status === 'ready' ? parseUtc(grid.times[hour]).toLocaleString([], { weekday: 'short', hour: 'numeric' }) : '';

  function locate() {
    setLocError('');
    navigator.geolocation?.getCurrentPosition((p) => { const c = [p.coords.latitude, p.coords.longitude]; setMe(c); setFlyTo({ center: c, zoom: 12, token: Date.now() }); }, () => setLocError('Location unavailable. Permission may be blocked.'), { timeout: 12000 });
  }

  return <div className="stack gap-5">
    <PageHead eyebrow="Explore" title="Maps">Pick what you want to see. Public report locations are rounded to about 100 m.</PageHead>
    <div className="chip-row" role="group" aria-label="Map view">
      {MODES.filter((m) => !m.needsOw || owReady).map((m) => <button key={m.value} type="button" className="chip" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}><m.icon aria-hidden="true" />{m.label}</button>)}
    </div>
    <div className="map-toolbar">
      <Segmented label="Area" value={region.value} onChange={(v) => set({ region: v })} options={REGIONS.map((r) => ({ value: r.value, label: r.label }))} />
      <div className="basemap-switch" role="group" aria-label="Base map">
        {['streets', 'terrain', 'satellite'].map((b) => <button key={b} type="button" className="basemap-btn" aria-pressed={basemap === b} onClick={() => setBasemap(b)}><span className="thumb" style={{ background: THUMB[b] }} />{b[0].toUpperCase() + b.slice(1)}</button>)}
      </div>
    </div>
    <div className="map-page">
      <MapView bounds={region.bounds} basemap={basemap} markers={markers} onMarkerClick={setSelected} height="min(68vh, 640px)" theme={resolvedTheme} flyTo={flyTo} label={`Map of ${region.label}`} overlay={owLayer && owReady ? owOverlay(owLayer) : null} inner={<>{rainLayer}{helpLayer}{meLayer}</>}>
        <div className="map-overlay" style={{ top: 12, right: 12 }}><IconButton icon={LocateFixed} label="Show my location" outlined onClick={locate} /></div>
        {mode === 'live' && owReady && <div className="map-overlay wx-layer-bar" style={{ left: 56, top: 12 }} role="group" aria-label="Weather layer">
          {OW_LAYERS.map((l) => <button key={l.value} type="button" className="wx-layer-btn" aria-pressed={owLayer === l.value} onClick={() => setOwLayer(l.value)}><l.icon aria-hidden="true" />{l.label}</button>)}
        </div>}
        {owLayer && owReady && <div className="map-overlay" style={{ left: 12, bottom: 28 }}><LayerLegend layer={owLayer} /></div>}
        {layers.rain && grid.status === 'ready' && <div className="map-overlay" style={{ left: 12, right: 12, bottom: 28 }}>
          <div className="time-scrub">
            <button type="button" className="icon-btn" aria-label={playing ? 'Pause rain animation' : 'Play rain animation'} onClick={() => setPlaying((p) => !p)}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
            <input type="range" min={0} max={grid.times.length - 1} value={hour} onChange={(e) => { setPlaying(false); setHour(Number(e.target.value)); }} aria-label="Forecast hour" aria-valuetext={hourLabel} />
            <span className="t-sm t-strong" style={{ minWidth: 76, textAlign: 'right' }}>{hour === 0 ? 'Now' : hourLabel}</span>
          </div>
        </div>}
      </MapView>
      <aside className="stack gap-3">
        {locError && <Badge tone="warning">{locError}</Badge>}
        {mode === 'live' && <Card pad><div className="stack gap-4">
          <span className="t-strong row gap-2"><CloudSun size={16} aria-hidden="true" />Weather now in {region.label}</span>
          <WeatherNowDetail center={region.center} />
          <SourceCompare center={region.center} openMeteoMm={omTotal} openMeteoAge={grid.ingested_at} />
          <span className="t-xs t-muted">The map layer is OpenWeather’s current model analysis, refreshed about every 10 minutes. It is not radar and not an official warning.</span>
        </div></Card>}
        {layers.rain && <Card pad><div className="stack gap-3">
          <span className="t-strong row gap-2"><CloudRain size={16} aria-hidden="true" />Rain forecast · mm per hour</span>
          {grid.status === 'ready' ? <>
            <div className="rain-scale" aria-hidden="true">{RAIN_LEGEND.map(([l, c]) => <span key={l} style={{ background: c }} />)}</div>
            <div className="row between t-xs t-muted">{RAIN_LEGEND.map(([l]) => <span key={l}>{l}</span>)}</div>
            <span className="t-xs t-muted">{grid.cells.length} forecast points · press play to see the next 24 hours. Model forecast from {grid.source}, updated {timeAgo(grid.ingested_at)}. Not an official warning.</span>
          </> : <span className="t-sm t-muted">{grid.status === 'loading' ? 'Loading forecast…' : 'No forecast is loaded for this area. Missing data does not mean dry conditions.'}</span>}
        </div></Card>}
        {layers.help && <Card className="side-panel">
          <div className="card-header"><div className="stack gap-1"><h2 className="card-title">Nearest help {me ? 'to you' : `to ${region.label} centre`}</h2><span className="t-xs t-muted">From OpenStreetMap — may be incomplete. Not an official shelter list.</span></div></div>
          {!me && <div style={{ padding: '0 var(--s-5) var(--s-3)' }}><Button size="sm" icon={Navigation} onClick={locate}>Sort by my location</Button></div>}
          {help.status === 'loading' && <p className="t-sm t-muted" style={{ padding: 'var(--s-4) var(--s-5)' }}>Finding hospitals, police and shelters…</p>}
          {help.status === 'error' && <EmptyState icon={LifeBuoy} title="Couldn’t load help points">OpenStreetMap could not be reached and nothing is saved yet for this area.</EmptyState>}
          {help.status === 'ready' && <div className="list">{helpSorted.slice(0, 12).map((p) => { const K = HELP_KIND[p.kind]; return <div key={p.id} className="list-item" style={{ cursor: 'default' }}>
            <span className="avatar-icon sm" style={{ background: K.color, color: '#fff' }}><K.icon aria-hidden="true" /></span>
            <button type="button" className="stack grow" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0, color: 'inherit' }} onClick={() => setFlyTo({ center: [p.lat, p.lon], zoom: 15, token: Date.now() })}><span className="t-sm t-strong">{p.name ?? K.label}</span><span className="t-xs t-muted">{K.label} · {p.km.toFixed(1)} km</span></button>
            {p.phone && <a className="icon-btn outlined" href={`tel:${p.phone}`} aria-label={`Call ${p.name ?? K.label}`}><Phone aria-hidden="true" /></a>}
            <a className="icon-btn outlined" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`} target="_blank" rel="noreferrer" aria-label={`Directions to ${p.name ?? K.label}`}><Navigation aria-hidden="true" /></a>
          </div>; })}{help.cached && <p className="t-xs t-muted" style={{ padding: 'var(--s-3) var(--s-5)' }}>Offline — showing saved results from {timeAgo(help.fetchedAt)}.</p>}{helpSorted.length === 0 && <p className="t-sm t-muted" style={{ padding: 'var(--s-4) var(--s-5)' }}>No help points are mapped in this area.</p>}</div>}
        </Card>}
        {layers.reports && (sel ? <Card pad><div className="stack gap-3">
          <span className="t-eyebrow">Selected report</span>
          <h2 className="t-h4">{categoryOf(sel.properties.category).label}</h2>
          <StateBadges report={sel.properties} />
          <span className="t-sm t-muted">Reported {timeAgo(sel.properties.created_at)} · {sel.properties.report_number}</span>
          <Button variant="primary" onClick={() => navigate(`reports/${sel.id}`)}>View details</Button>
        </div></Card> : <Card className="side-panel">
          <div className="card-header"><h2 className="card-title">Reports here</h2><span className="t-xs t-muted">{markers.length}</span></div>
          {markers.length ? <div className="list">{reports.items.filter((f) => markers.some((m) => m.id === f.id)).slice(0, 30).map((f) => { const c = categoryOf(f.properties.category); const v = VERIFICATION[f.properties.verification_state] ?? VERIFICATION.unverified; return <button type="button" key={f.id} className="list-item" onClick={() => { setSelected(f.id); setFlyTo({ center: [f.geometry.coordinates[1], f.geometry.coordinates[0]], zoom: 12, token: Date.now() }); }}>
            <span className={`avatar-icon sm tone-${v.tone}`}><c.icon aria-hidden="true" /></span>
            <span className="stack grow"><span className="t-sm t-strong">{c.short}</span><span className="t-xs t-muted">{v.label} · {timeAgo(f.properties.created_at)}</span></span>
          </button>; })}</div> : <EmptyState icon={MapPin} title="Nothing mapped here">{reports.status === 'error' ? 'The server could not be reached.' : 'Reports sent with GPS or a map pin appear here.'}</EmptyState>}
        </Card>)}
      </aside>
    </div>
  </div>;
}
