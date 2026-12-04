import React, { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Alert, Button, Card, Icon, SectionTitle, SelectField, StatusTag, Text } from '../../shared/components/Ui.jsx';
import { getMapFeatures } from '../../shared/api/client.js';
import { demoLocations } from '../data/mockData.js';
import { regions } from '../data/regions.js';

const tileUrl = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const reportColour = 'var(--ux4g-text-brand-primary-default)';
const forecastColour = 'var(--ux4g-text-info)';
const regionOptions = demoLocations.map(({ value, label }) => ({ value, label }));

export default function ExplorePage({ location, locationLabel, onSetLocation, dataMode }) {
  const [layers, setLayers] = useState({ forecasts: true, reports: true });
  const [forecastData, setForecastData] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [search, setSearch] = useState('');
  const [mapState, setMapState] = useState('loading');
  const [mapError, setMapError] = useState('');
  const [viewReset, setViewReset] = useState(0);
  const region = regions[location] ?? regions.uttarakhand;
  const center = region.center;

  useEffect(() => {
    if (dataMode !== 'backend') {
      setForecastData([]);
      setReportData([]);
      setMapState('demo');
      return undefined;
    }
    let active = true;
    setMapState('loading');
    setMapError('');
    Promise.all([
      getMapFeatures(region.bounds, 'environmental-forecasts'),
      getMapFeatures(region.bounds, 'community-reports'),
    ]).then(([forecasts, reports]) => {
      if (!active) return;
      setForecastData(forecasts.features ?? []);
      setReportData(reports.features ?? []);
      setMapState('available');
    }).catch((error) => {
      if (!active) return;
      setForecastData([]);
      setReportData([]);
      setMapError(error.message);
      setMapState('unavailable');
    });
    return () => { active = false; };
  }, [dataMode, region]);

  const forecastMarkers = useMemo(() => {
    const precipitation = forecastData.filter((feature) => feature.properties.variable === 'precipitation');
    const now = Date.now();
    const nearest = new Map();
    for (const feature of precipitation) {
      const key = feature.geometry.coordinates.join(',');
      const time = new Date(feature.properties.valid_at).getTime();
      const current = nearest.get(key);
      if (!current || Math.abs(time - now) < Math.abs(new Date(current.properties.valid_at).getTime() - now)) nearest.set(key, feature);
    }
    return [...nearest.values()];
  }, [forecastData]);

  const visibleReports = reportData.filter((feature) => {
    const text = `${feature.properties.title} ${feature.properties.category} ${feature.properties.report_number}`.toLowerCase();
    return text.includes(search.trim().toLowerCase());
  });
  const visibleForecasts = forecastMarkers.filter((feature) => {
    const text = `${feature.properties.variable} ${feature.properties.value} ${feature.properties.unit}`.toLowerCase();
    return text.includes(search.trim().toLowerCase());
  });
  const markerTotal = (layers.forecasts ? visibleForecasts.length : 0) + (layers.reports ? visibleReports.length : 0);

  function toggleLayer(key, value) {
    setLayers((current) => ({ ...current, [key]: value }));
    setSelectedFeature(null);
  }

  return <div className="page-content explore-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Explore" title="Explore your area" description="See community reports and weather-model forecasts on a real map. Data appears only when it is available from the connected source." action={<StatusTag tone={dataMode === 'backend' && mapState === 'available' ? 'success' : 'neutral'}>{dataMode === 'backend' && mapState === 'available' ? 'Map data connected' : 'Map view'}</StatusTag>} />

    <Card className="map-card">
      <div className="ux4g-card-body ux4g-grid ux4g-gap-m">
        <div className="map-toolbar">
          <SelectField id="map-region" label="Area" value={location} options={regionOptions} onChange={onSetLocation} />
          <div className="map-search-field ux4g-form-group ux4g-grid ux4g-gap-xs">
            <label className="ux4g-label-m-default" htmlFor="map-search">Find a visible report or forecast</label>
            <div className="ux4g-input-container ux4g-input-m ux4g-input-default ux4g-border-neutral-strong ux4g-w-100"><Icon>search</Icon><input id="map-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this area" autoComplete="off" /></div>
          </div>
          <Button variant="outline" size="m" icon="my_location" onClick={() => { setSelectedFeature(null); setViewReset((count) => count + 1); }} aria-label={`Center map on ${locationLabel}`}>Center map</Button>
        </div>

        <div className="map-workspace">
          <div className="map-canvas-shell">
            <MapContainer className="map-canvas" center={center} zoom={region.zoom} minZoom={5} maxZoom={18} scrollWheelZoom={false} zoomControl={false} aria-label={`Interactive map of ${locationLabel}`}>
              <MapViewport center={center} zoom={region.zoom} resetKey={viewReset} />
              <TileLayer url={tileUrl} attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>' maxZoom={19} />
              <ZoomControl position="bottomright" />
              {layers.forecasts && visibleForecasts.map((feature) => {
                const [longitude, latitude] = feature.geometry.coordinates;
                return <CircleMarker key={feature.id} center={[latitude, longitude]} radius={10} pathOptions={{ color: forecastColour, fillColor: forecastColour, fillOpacity: 0.8, weight: 3 }} eventHandlers={{ click: () => setSelectedFeature(feature) }}>
                  <Popup><FeaturePopup feature={feature} /></Popup>
                </CircleMarker>;
              })}
              {layers.reports && visibleReports.map((feature) => {
                const [longitude, latitude] = feature.geometry.coordinates;
                return <CircleMarker key={feature.id} center={[latitude, longitude]} radius={9} pathOptions={{ color: reportColour, fillColor: reportColour, fillOpacity: 0.9, weight: 3 }} eventHandlers={{ click: () => setSelectedFeature(feature) }}>
                  <Popup><FeaturePopup feature={feature} /></Popup>
                </CircleMarker>;
              })}
            </MapContainer>
            <div className="map-area-chip ux4g-bg-neutral-elevated ux4g-b-1 ux4g-border-neutral-subtle ux4g-radius-full ux4g-px-s ux4g-py-xs"><Icon>location_on</Icon><Text as="span" scale="label-s" strong>{locationLabel}</Text></div>
          </div>

          <aside className="map-side-panel" aria-label="Map data and layers">
            <Card className="map-layer-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
              <div className="section-heading-row"><div><Text as="h2" scale="title-s" strong>Map layers</Text><Text scale="body-xs">Switch information on or off</Text></div><StatusTag tone={mapState === 'available' ? 'success' : mapState === 'unavailable' ? 'error' : 'neutral'}>{mapState === 'loading' ? 'Loading' : mapState === 'unavailable' ? 'Unavailable' : dataMode === 'backend' ? 'Connected' : 'Demo mode'}</StatusTag></div>
              <div className="layer-toggle-list">
                <LayerToggle id="forecast-layer" checked={layers.forecasts} onChange={(value) => toggleLayer('forecasts', value)} icon="rainy" label="Rainfall forecast" detail={`${forecastMarkers.length} model point${forecastMarkers.length === 1 ? '' : 's'}`} />
                <LayerToggle id="report-layer" checked={layers.reports} onChange={(value) => toggleLayer('reports', value)} icon="forum" label="Community reports" detail={`${reportData.length} mapped report${reportData.length === 1 ? '' : 's'}`} />
              </div>
              <div className="map-legend ux4g-grid ux4g-gap-s" aria-label="Map legend">
                <Text as="span" scale="label-s" strong>Legend</Text>
                <span><i className="map-legend-dot forecast-dot" aria-hidden="true" /> Weather-model forecast</span>
                <span><i className="map-legend-dot report-dot" aria-hidden="true" /> Community observation</span>
              </div>
            </div></Card>

            <Card className="map-detail-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-s">
              <Text as="h2" scale="title-s" strong>{selectedFeature ? featureTitle(selectedFeature) : 'Area overview'}</Text>
              {selectedFeature ? <FeatureDetails feature={selectedFeature} /> : <>
                <div className="map-stat-row"><span><Text as="span" scale="heading-m" strong>{layers.forecasts ? visibleForecasts.length : 0}</Text><Text as="span" scale="label-s">Forecast points</Text></span><span><Text as="span" scale="heading-m" strong>{layers.reports ? visibleReports.length : 0}</Text><Text as="span" scale="label-s">Mapped reports</Text></span></div>
                <Text scale="body-xs">Reports are approximate. A community report is not verified just because it appears here.</Text>
              </>}
              <Button variant="quiet" size="m" icon="refresh" onClick={() => setSearch('')}>Clear map search</Button>
            </div></Card>
          </aside>
        </div>
        {mapState === 'unavailable' && <Alert tone="warning" icon="cloud_off"><Text scale="body-s">The JALDRISHTI API could not load mapped data. The base map remains available; no sample incident markers are added. {mapError}</Text></Alert>}
        {dataMode !== 'backend' && <Alert tone="info" icon="info"><Text scale="body-s">Demo mode has no mapped incident data. Switch the frontend to backend mode to view reports and forecasts stored by the API.</Text></Alert>}
        {mapState === 'available' && markerTotal === 0 && <Text scale="body-s" className="map-empty-note">No mapped reports or model points are available in this selected area yet.</Text>}
        <Text scale="label-s" className="map-disclaimer">Weather values are model forecasts, not river-gauge readings or official warnings. Map tiles by OpenStreetMap contributors.</Text>
      </div>
    </Card>
  </div>;
}

function MapViewport({ center, zoom, resetKey }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, zoom, { animate: false }); }, [center, zoom, resetKey, map]);
  return null;
}

function LayerToggle({ id, checked, onChange, icon, label, detail }) {
  return <label className="ux4g-checkbox ux4g-checkbox-m layer-toggle" htmlFor={id}>
    <input className="ux4g-checkbox-input" id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <span className="ux4g-checkbox-control ux4g-border-neutral-strong"><span className="ux4g-checkmark" /></span>
    <span className="ux4g-checkbox-content ux4g-d-flex ux4g-ai-center ux4g-gap-s"><Icon>{icon}</Icon><span className="map-layer-copy"><Text as="span" scale="body-s" strong>{label}</Text><Text as="span" scale="label-s">{detail}</Text></span></span>
  </label>;
}

function featureTitle(feature) {
  return feature.properties.feature_type === 'environmental_forecast' ? 'Rainfall forecast' : feature.properties.title || 'Community report';
}

function FeaturePopup({ feature }) {
  const properties = feature.properties;
  return <div className="map-popup ux4g-grid ux4g-gap-xs">
    <Text as="strong" scale="label-l" strong>{featureTitle(feature)}</Text>
    {properties.feature_type === 'environmental_forecast'
      ? <><Text scale="body-s">{properties.value} {properties.unit} precipitation</Text><Text scale="label-s">Valid {new Date(properties.valid_at).toLocaleString()}</Text><Text scale="label-s">Weather-model forecast · {properties.quality}</Text></>
      : <><Text scale="body-s">{properties.category} · {properties.report_number}</Text><Text scale="label-s">{properties.verification_state} · {properties.operational_state}</Text><Text scale="label-s">{new Date(properties.created_at).toLocaleString()}</Text></>}
  </div>;
}

function FeatureDetails({ feature }) {
  const properties = feature.properties;
  return properties.feature_type === 'environmental_forecast'
    ? <><StatusTag tone="info">Model forecast</StatusTag><Text scale="heading-s" strong>{properties.value} {properties.unit}</Text><Text scale="body-s">Precipitation forecast</Text><Text scale="label-s">Valid {new Date(properties.valid_at).toLocaleString()}</Text><Text scale="label-s">Quality: {properties.quality}</Text></>
    : <><StatusTag tone={properties.verification_state === 'verified' ? 'success' : 'neutral'}>{properties.verification_state}</StatusTag><Text scale="body-s">{properties.category}</Text><Text scale="label-s">{properties.report_number} · {new Date(properties.created_at).toLocaleString()}</Text></>;
}
