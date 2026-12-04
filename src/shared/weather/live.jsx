import React, { useEffect, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, Thermometer, Wind } from 'lucide-react';
import { getCurrentWeather, getOwForecast, getWeatherStatus, weatherTileUrl } from '../api/client.js';
import { timeAgo } from '../domain.js';

/* OpenWeather as a second, independent source. Every value carries its source and age.
   If the server has no key, everything here quietly hides — nothing is invented. */

export const OW_LAYERS = [
  { value: 'precipitation_new', label: 'Rain now', icon: CloudRain, legend: [['Light', '#a0c8ff'], ['Moderate', '#5a8fff'], ['Heavy', '#2b4dff'], ['Very heavy', '#9b2bff']] },
  { value: 'clouds_new', label: 'Clouds', icon: Cloud, legend: [['Thin', 'rgb(255 255 255 / .35)'], ['Thick', 'rgb(240 240 240 / .9)']] },
  { value: 'wind_new', label: 'Wind', icon: Wind, legend: [['Calm', '#eef7d8'], ['Breezy', '#c7a0ff'], ['Strong', '#7a3cff']] },
  { value: 'temp_new', label: 'Temperature', icon: Thermometer, legend: [['Cold', '#3b6dff'], ['Mild', '#ffd84d'], ['Hot', '#ff4d2b']] },
];
export const OW_ATTRIBUTION = 'Weather layer &copy; <a href="https://openweathermap.org/">OpenWeather</a>';
export const owOverlay = (layer, opacity = 0.85) => ({ url: weatherTileUrl(layer), opacity, attribution: OW_ATTRIBUTION });

let statusPromise;
export function useWeatherConfigured() {
  const [ok, setOk] = useState(null);
  useEffect(() => {
    statusPromise ??= getWeatherStatus().then((r) => r.configured).catch(() => false);
    let live = true; statusPromise.then((v) => live && setOk(v)); return () => { live = false; };
  }, []);
  return ok;
}

const cache = new Map();
function useCached(key, fetcher, enabled = true) {
  const [state, setState] = useState(() => cache.get(key) ?? { status: 'loading' });
  const [attempt, setAttempt] = useState(0); // retry after an error (e.g. the per-minute budget was used up)
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true; let retry;
    const hit = cache.get(key);
    if (hit?.status === 'ready' && Date.now() - hit.at < 5 * 60e3) { setState(hit); return undefined; }
    fetcher().then((r) => { const v = { status: 'ready', data: r.data, at: Date.now() }; cache.set(key, v); if (live) setState(v); })
      .catch((e) => { if (live) { setState({ status: 'error', message: e.message }); retry = setTimeout(() => live && setAttempt((n) => n + 1), 45000); } });
    return () => { live = false; clearTimeout(retry); };
  }, [key, enabled, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}
export const useCurrentWeather = ([lat, lon], enabled = true) => useCached(`now:${lat},${lon}`, () => getCurrentWeather(lat, lon), enabled);
export const useOwForecast = ([lat, lon], hours = 24, enabled = true) => useCached(`fc:${lat},${lon},${hours}`, () => getOwForecast(lat, lon, hours), enabled);

export function conditionIcon(d) {
  const c = d?.condition; const night = d?.icon?.endsWith('n');
  return c === 'Thunderstorm' ? CloudLightning : c === 'Drizzle' ? CloudDrizzle : c === 'Rain' ? CloudRain : c === 'Snow' ? CloudSnow
    : ['Mist', 'Fog', 'Haze', 'Smoke', 'Dust'].includes(c) ? CloudFog : c === 'Clear' ? (night ? Moon : Sun) : d?.clouds_pct < 60 ? CloudSun : Cloud;
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

/** One-line "now" chip: 14° · Overcast clouds. */
export function WeatherNowChip({ center, className = 'hero-status' }) {
  const ok = useWeatherConfigured();
  const now = useCurrentWeather(center, ok === true);
  if (ok !== true || now.status !== 'ready') return null;
  const d = now.data; const Icon = conditionIcon(d);
  return <span className={className} title={`${d.attribution} · observed ${timeAgo(d.observed_at)}`}>
    <Icon aria-hidden="true" />{Math.round(d.temperature_c)}° · {cap(d.description)}{d.rain_1h_mm > 0 ? ` · ${d.rain_1h_mm} mm last hour` : ''}
  </span>;
}

/** Full current-conditions card body. */
export function WeatherNowDetail({ center, place }) {
  const ok = useWeatherConfigured();
  const now = useCurrentWeather(center, ok === true);
  if (ok === false) return <span className="t-sm t-muted">OpenWeather is not connected on this server.</span>;
  if (ok == null || now.status === 'loading') return <span className="t-sm t-muted">Loading current weather…</span>;
  if (now.status === 'error') return <span className="t-sm t-muted">{now.message}</span>;
  const d = now.data; const Icon = conditionIcon(d);
  return <div className="wx-now">
    <span className="wx-now-icon"><Icon aria-hidden="true" /></span>
    <div className="stack gap-1 grow">
      <span className="row gap-2" style={{ alignItems: 'baseline' }}><span className="wx-temp">{Math.round(d.temperature_c)}°</span><span className="t-strong">{cap(d.description)}</span></span>
      <span className="t-xs t-muted">Feels {Math.round(d.feels_like_c)}° · humidity {d.humidity_pct}% · wind {Math.round(d.wind_kph)} km/h{d.rain_1h_mm > 0 ? ` · rain ${d.rain_1h_mm} mm/h` : ''}</span>
      <span className="t-xs t-muted">{place ?? d.place ?? 'Nearest station'} · OpenWeather, observed {timeAgo(d.observed_at)}</span>
    </div>
  </div>;
}

/** Two models side by side for the next 24 h. Disagreement is shown, not hidden. */
export function SourceCompare({ center, openMeteoMm, openMeteoAge }) {
  const ok = useWeatherConfigured();
  const fc = useOwForecast(center, 24, ok === true);
  if (ok !== true) return null;
  const ow = fc.status === 'ready' ? fc.data.total_rain_mm : null;
  const rows = [{ label: 'Open-Meteo', mm: openMeteoMm, note: openMeteoAge ? `hourly · updated ${timeAgo(openMeteoAge)}` : 'hourly' }, { label: 'OpenWeather', mm: ow, note: fc.status === 'ready' ? `3-hourly · fetched ${timeAgo(fc.data.fetched_at)}` : fc.status === 'error' ? fc.message : 'loading…' }];
  const max = Math.max(1, ...rows.map((r) => r.mm ?? 0));
  const both = rows.every((r) => r.mm != null);
  const diff = both ? Math.abs(rows[0].mm - rows[1].mm) : 0;
  return <div className="stack gap-3">
    <span className="t-strong t-sm">Rain in the next 24 hours · two forecasts</span>
    {rows.map((r) => <div key={r.label} className="wx-cmp">
      <span className="t-sm">{r.label}</span>
      <span className="wx-bar"><i style={{ width: `${r.mm == null ? 0 : Math.max(2, (r.mm / max) * 100)}%` }} /></span>
      <span className="t-sm t-strong t-num">{r.mm == null ? '—' : `${r.mm} mm`}</span>
      <span className="t-xs t-muted wx-note">{r.note}</span>
    </div>)}
    {both && <span className="t-xs t-muted">{diff >= 5 ? 'The two forecasts disagree. Plan for the wetter one.' : 'The two forecasts broadly agree.'} Both are computer models, not official warnings.</span>}
  </div>;
}

export function LayerLegend({ layer }) {
  const L = OW_LAYERS.find((l) => l.value === layer);
  if (!L) return null;
  return <div className="wx-legend"><span className="t-xs t-strong">{L.label}</span>{L.legend.map(([t, c]) => <span key={t} className="t-xs"><i style={{ background: c }} />{t}</span>)}<span className="t-xs t-muted">OpenWeather · live</span></div>;
}

/** Console: one row per district — now, and next-24 h rain from OpenWeather. */
export function DistrictWeatherRow({ region }) {
  const ok = useWeatherConfigured();
  const now = useCurrentWeather(region.center, ok === true);
  const fc = useOwForecast(region.center, 24, ok === true);
  if (ok !== true) return null;
  const d = now.data; const Icon = d ? conditionIcon(d) : Cloud;
  const rain = fc.status === 'ready' ? fc.data.total_rain_mm : null;
  return <div className="wx-row">
    <span className="wx-row-icon"><Icon aria-hidden="true" /></span>
    <span className="stack grow" style={{ minWidth: 0 }}><span className="t-sm t-strong">{region.label}</span><span className="t-xs t-muted truncate">{d ? `${Math.round(d.temperature_c)}° · ${cap(d.description)}` : now.status === 'error' ? 'Unavailable' : 'Loading…'}</span></span>
    <span className="stack" style={{ alignItems: 'flex-end' }}><span className="t-sm t-strong t-num">{rain == null ? '—' : `${rain} mm`}</span><span className="t-xs t-muted">next 24 h</span></span>
  </div>;
}
