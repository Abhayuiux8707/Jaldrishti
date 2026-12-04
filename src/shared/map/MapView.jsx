import React, { useEffect, useMemo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/* Basemap: OpenStreetMap standard tiles (free, attribution required, light use only under the OSMF tile policy).
   Set VITE_MAP_TILES to a licensed provider URL before production or offline deployment. Dark mode darkens tiles with CSS. */
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const BASEMAPS = {
  streets: { label: 'Streets', url: import.meta.env.VITE_MAP_TILES || import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR, maxZoom: 19 },
  terrain: { label: 'Terrain', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attribution: `${OSM_ATTR}, SRTM | style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`, maxZoom: 17, subdomains: 'abc' },
  satellite: { label: 'Satellite', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics', maxZoom: 18 },
};

const iconCache = new Map();
function pinIcon({ Icon, tone, selected, demo }) {
  const key = `${Icon?.displayName ?? Icon?.name}-${tone}-${selected}-${demo}`;
  if (!iconCache.has(key)) {
    const html = renderToStaticMarkup(<div className={`map-pin tone-${tone}${selected ? ' is-selected' : ''}${demo ? ' is-demo' : ''}`}>{Icon && <Icon strokeWidth={2.4} />}</div>);
    iconCache.set(key, L.divIcon({ html, className: '', iconSize: [34, 34], iconAnchor: [17, 34], tooltipAnchor: [0, -30] }));
  }
  return iconCache.get(key);
}
const dropIcon = L.divIcon({ html: '<div class="map-drop"></div>', className: '', iconSize: [22, 22], iconAnchor: [11, 11] });

function FitBounds({ bounds, points }) {
  const map = useMap();
  useEffect(() => {
    if (points?.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 12 });
    else if (bounds) map.fitBounds([[bounds.south, bounds.west], [bounds.north, bounds.east]], { padding: [12, 12] });
  }, [map, bounds, JSON.stringify(points ?? [])]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function Recenter({ center, zoom, token }) {
  const map = useMap();
  useEffect(() => { if (center && token) map.flyTo(center, zoom ?? map.getZoom(), { duration: 0.6 }); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function ClickCapture({ onMapClick }) {
  useMapEvents({ click: (event) => onMapClick?.([event.latlng.lat, event.latlng.lng]) });
  return null;
}

function SizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export default function MapView({ center = [29, 84], zoom = 6, bounds, fitPoints, markers = [], circles = [], pin, onMarkerClick, onMapClick, height = 360, theme = 'light', label = 'Map', flyTo, children, inner, overlay, basemap = 'streets', scrollWheelZoom = true }) {
  const base = BASEMAPS[basemap] ?? BASEMAPS.streets;
  const keyed = useMemo(() => markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lon)), [markers]);
  return <div className="map-frame" data-map-theme={basemap === 'streets' ? theme : 'light'} style={{ height }} role="region" aria-label={label}>
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={scrollWheelZoom} zoomControl attributionControl style={{ height: '100%' }} keyboard>
      <TileLayer key={base.url} url={base.url} attribution={base.attribution} maxZoom={base.maxZoom} {...(base.subdomains ? { subdomains: base.subdomains } : {})} />
      {overlay && <TileLayer key={overlay.url} url={overlay.url} attribution={overlay.attribution} opacity={overlay.opacity ?? 0.85} maxNativeZoom={8} maxZoom={19} zIndex={5} className="wx-tiles" />}
      {inner}
      <SizeWatcher />
      <FitBounds bounds={bounds} points={fitPoints} />
      {flyTo && <Recenter center={flyTo.center} zoom={flyTo.zoom} token={flyTo.token} />}
      {onMapClick && <ClickCapture onMapClick={onMapClick} />}
      {circles.map((c) => <CircleMarker key={c.id} center={[c.lat, c.lon]} radius={c.radius} pathOptions={{ color: c.color, fillColor: c.color, fillOpacity: c.opacity ?? 0.35, weight: 1 }}>
        {c.label && <Tooltip direction="top">{c.label}</Tooltip>}
      </CircleMarker>)}
      {keyed.map((m) => <Marker key={m.id} position={[m.lat, m.lon]} icon={pinIcon(m)} keyboard title={m.label} alt={m.label} zIndexOffset={m.selected ? 1000 : 0}
        eventHandlers={{ click: () => onMarkerClick?.(m.id), keypress: (e) => { if (e.originalEvent.key === 'Enter') onMarkerClick?.(m.id); } }}>
        <Tooltip direction="top" offset={[0, -4]}>{m.label}</Tooltip>
      </Marker>)}
      {pin && <Marker position={pin} icon={dropIcon} keyboard={false} />}
    </MapContainer>
    {children}
  </div>;
}
