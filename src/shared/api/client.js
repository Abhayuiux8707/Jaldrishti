/** Single API boundary for both apps. Every function returns server data unchanged in meaning. */
// Same-origin by default: the dev server (and production reverse proxy) forwards /api and /health to FastAPI.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const ORIGIN = API_BASE.startsWith('http') ? new URL(API_BASE).origin : '';
const TOKEN_KEY = 'jaldrishti.ops.session';

export class ApiError extends Error {
  constructor(message, { status, code, offline } = {}) { super(message); this.status = status; this.code = code; this.offline = offline; }
}

export function getSession() {
  try { const s = JSON.parse(sessionStorage.getItem(TOKEN_KEY)); return s && new Date(s.expires_at) > new Date() ? s : null; } catch { return null; }
}
export function setSession(session) { try { session ? sessionStorage.setItem(TOKEN_KEY, JSON.stringify(session)) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage optional */ } }

async function request(path, { method = 'GET', body, headers = {}, auth = false, timeoutMs = 12000, base = API_BASE } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const session = auth ? getSession() : null;
  try {
    const response = await fetch(`${base}${path}`, {
      method, signal: controller.signal, body: body ? JSON.stringify(body) : undefined,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(session ? { Authorization: `Bearer ${session.token}` } : {}), ...headers },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && auth) { setSession(null); window.dispatchEvent(new Event('jaldrishti:signed-out')); }
      throw new ApiError(payload?.error?.message ?? payload?.detail?.message ?? `Request failed (${response.status}).`, { status: response.status, code: payload?.error?.code ?? payload?.detail?.code });
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') throw new ApiError('The server took too long to respond.', { offline: true });
    throw new ApiError('The JALDRISHTI server could not be reached.', { offline: true });
  } finally { clearTimeout(timer); }
}

const qs = (params) => { const p = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); }); return p.toString(); };

// ---- Health
export const getHealth = () => request('/health/ready', { base: ORIGIN, timeoutMs: 5000 });

// ---- Community (public, privacy-filtered)
export const submitReport = (body, idempotencyKey) => request('/reports', { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } });
export const listReports = (params = {}) => request(`/reports?${qs({ page_size: 50, sort: 'newest', ...params })}`);
export const getReport = (id) => request(`/reports/${encodeURIComponent(id)}`);
export const getReportHistory = (id) => request(`/reports/${encodeURIComponent(id)}/history`);
export const getMapFeatures = (bounds, layer, limit = 500) => request(`/map/features?${qs({ ...bounds, layer, limit })}`);
export const getRainSeries = (lat, lon) => request(`/environmental-data/series?${qs({ variable: 'precipitation', observation_type: 'forecast', latitude: lat, longitude: lon, since: new Date(Date.now() - 3600e3).toISOString(), page_size: 72 })}`);
export const getSources = () => request('/sources');
export const getActiveAlerts = (district) => request(`/alerts/active${district ? `?${qs({ district })}` : ''}`);

// ---- Authority (signed in)
export const getAuthConfig = () => request('/auth/config').then((r) => r.data).catch(() => ({ open_access: false }));

export async function signIn(email, password) {
  const result = await request('/auth/login', { method: 'POST', body: { email, password } });
  setSession({ token: result.data.token, expires_at: result.data.expires_at, user: result.data.user });
  return result.data.user;
}
export const signOut = () => setSession(null);
export const opsOverview = () => request('/authority/overview', { auth: true });
export const opsReports = (params = {}) => request(`/authority/reports?${qs({ page_size: 100, ...params })}`, { auth: true });
export const opsReport = (id) => request(`/authority/reports/${encodeURIComponent(id)}`, { auth: true });
export const opsVerify = (id, body) => request(`/reports/${encodeURIComponent(id)}/verification`, { method: 'POST', body, auth: true });
export const opsSetOperational = (id, new_status, reason) => request(`/reports/${encodeURIComponent(id)}/status`, { method: 'POST', body: { dimension: 'operational', new_status, reason }, auth: true });
export const opsAssign = (id, team, note) => request(`/authority/incidents/${encodeURIComponent(id)}/assign`, { method: 'POST', body: { team, note }, auth: true });
export const opsNote = (id, body) => request(`/authority/incidents/${encodeURIComponent(id)}/notes`, { method: 'POST', body: { body }, auth: true });
export const opsAudit = (limit = 100) => request(`/authority/audit?limit=${limit}`, { auth: true });
export const opsSourceRuns = (id) => request(`/sources/${encodeURIComponent(id)}/runs?limit=20`, { auth: true });
export const opsIngest = (id, latitude, longitude) => request(`/sources/${encodeURIComponent(id)}/ingest`, { method: 'POST', body: { latitude, longitude }, auth: true, timeoutMs: 45000 });
export const getRainGrid = (bounds, hours = 24) => request(`/environmental-data/grid?${qs({ variable: 'precipitation', hours, ...bounds })}`);

/* Help points (hospitals, police, fire stations, shelters) from OpenStreetMap, fetched and cached by our API
   so they load fast on phones and survive Overpass outages. Also cached on the device for offline use. */
export async function getHelpPoints(bounds) {
  const key = `jaldrishti.help.${[bounds.south, bounds.west, bounds.north, bounds.east].join(',')}`;
  try {
    const r = await request(`/help-points?${qs(bounds)}`, { timeoutMs: 45000 });
    const payload = { points: r.data.points, fetchedAt: r.data.fetched_at };
    try { localStorage.setItem(key, JSON.stringify(payload)); } catch { /* optional */ }
    return { ...payload, cached: Boolean(r.stale) };
  } catch (error) {
    try { const cached = JSON.parse(localStorage.getItem(key)); if (cached) return { ...cached, cached: true }; } catch { /* ignore */ }
    throw error;
  }
}

/* OpenWeather (second source). The key lives only on our server; these go through our API. */
export const getWeatherStatus = () => request('/weather/status', { timeoutMs: 6000 });
export const getCurrentWeather = (lat, lon) => request(`/weather/current?${qs({ lat, lon })}`);
export const getOwForecast = (lat, lon, hours = 24) => request(`/weather/forecast?${qs({ lat, lon, hours })}`);
export const weatherTileUrl = (layer) => `${API_BASE}/weather/tiles/${layer}/{z}/{x}/{y}.png`;

/* District alerts issued by officials, and presenter demo-data controls. */
export const opsAlerts = () => request('/authority/alerts', { auth: true });
export const opsIssueAlert = (body) => request('/authority/alerts', { method: 'POST', body, auth: true });
export const opsEndAlert = (id, reason) => request(`/authority/alerts/${encodeURIComponent(id)}/end`, { method: 'POST', body: { reason }, auth: true });
export const opsDemoStatus = () => request('/authority/demo', { auth: true });
export const opsDemoSeed = () => request('/authority/demo/seed', { method: 'POST', auth: true, timeoutMs: 30000 });
export const opsDemoClear = () => request('/authority/demo/clear', { method: 'POST', auth: true, timeoutMs: 30000 });
