const configuredBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const API_BASE = configuredBase.replace(/\/$/, '');
const HEALTH_BASE = new URL(API_BASE).origin;

async function request(url, { method = 'GET', body, headers = {}, timeoutMs = 10000 } = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload?.error?.message ?? payload?.detail?.message ?? `Request failed (${response.status}).`);
      error.status = response.status;
      error.code = payload?.error?.code ?? payload?.detail?.code;
      throw error;
    }
    return payload;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The JALDRISHTI API took too long to respond. Try again.');
    if (error instanceof TypeError) throw new Error('The JALDRISHTI API could not be reached. Check that the backend is running.');
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

// The API stores UTC. SQLite development mode drops the offset, so treat zone-less timestamps as UTC rather than local time.
function parseUtc(value) {
  if (!value) return null;
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
}

function toCommunityReport(raw) {
  const status = raw.verification_state === 'verified' ? 'backend_verified'
    : raw.verification_state === 'rejected' ? 'backend_rejected'
      : raw.verification_state === 'under_review' ? 'backend_under_review'
        : raw.verification_state === 'needs_more_information' ? 'backend_needs_information'
          : raw.verification_state === 'duplicate' ? 'backend_duplicate' : 'backend_received';
  const created = parseUtc(raw.created_at) ?? new Date();
  const precisionLabels = { gps: 'GPS location', manual: 'Place entered by reporter', map_pin: 'Map pin', area_label: 'Selected area · approximate', unknown: 'Location unknown' };
  return {
    id: raw.id, reportNumber: raw.report_number, category: raw.category,
    location: raw.location_name || 'Location unknown', locationPrecision: raw.location_precision,
    locationPrecisionLabel: precisionLabels[raw.location_precision] || raw.location_precision,
    description: raw.description || 'No description added.', status,
    source: 'Community report · received by JALDRISHTI API', updated: `Received · ${created.toLocaleString()}`,
    createdAt: raw.created_at, verified: raw.verification_state === 'verified', isBackend: true, isLocal: false,
    operationalState: raw.operational_state,
    operationalLabel: operationalLabels[raw.operational_state] ?? raw.operational_state,
    timeline: [{ status, label: 'Persisted by JALDRISHTI API', time: created.toLocaleString() }],
  };
}

const operationalLabels = {
  new: 'New · not yet acknowledged', acknowledged: 'Acknowledged', monitoring: 'Monitoring',
  response_initiated: 'Response initiated', resolved: 'Resolved', closed: 'Closed',
};
const verificationKeys = {
  unverified: 'backend_received', under_review: 'backend_under_review', verified: 'backend_verified',
  rejected: 'backend_rejected', needs_more_information: 'backend_needs_information', duplicate: 'backend_duplicate',
};

function toTimelineEvent(row) {
  const time = parseUtc(row.created_at).toLocaleString();
  if (row.dimension === 'verification') return { status: verificationKeys[row.new_status] ?? row.new_status, label: row.new_status, time };
  if (row.dimension === 'operational') return { status: `operational_${row.new_status}`, label: `Response status: ${operationalLabels[row.new_status] ?? row.new_status}`, time };
  return { status: 'backend_received', label: 'Received by platform', time };
}

/** Fetches the server's current state and full status history for one report. */
export async function getReportWithHistory(reportId) {
  const id = encodeURIComponent(reportId);
  const [detail, history] = await Promise.all([request(`${API_BASE}/reports/${id}`), request(`${API_BASE}/reports/${id}/history`)]);
  const report = toCommunityReport(detail.data);
  const checkedAt = new Date();
  return { ...report, timeline: history.data.map(toTimelineEvent), updated: `Checked with server · ${checkedAt.toLocaleString()}`, checkedAt: checkedAt.toISOString() };
}

export async function getApiHealth() {
  return request(`${HEALTH_BASE}/health/ready`, { timeoutMs: 5000 });
}

export async function getReports({ page = 1, pageSize = 100, area } = {}) {
  const params = new URLSearchParams({ page: String(page), page_size: String(pageSize), sort: 'newest' });
  if (area) params.set('area', area);
  const result = await request(`${API_BASE}/reports?${params}`);
  return { reports: result.data.map(toCommunityReport), pagination: result.pagination };
}

export async function submitReport(report, idempotencyKey, selectedAreaLabel) {
  const precisionMap = { approximate: 'area_label', manual: 'manual', map: 'map_pin', unknown: 'unknown' };
  const body = {
    category: report.category,
    description: report.description === 'No description added.' ? '' : report.description,
    location_name: report.locationPrecision === 'unknown' ? null : report.location,
    location_precision: precisionMap[report.locationPrecision] || 'unknown',
    location_source: report.locationPrecision === 'manual' ? 'manual' : report.locationPrecision === 'map' ? 'map_pin' : 'unknown',
    district: selectedAreaLabel?.split(',')[0]?.trim() || null,
    state_or_region: selectedAreaLabel?.split(',')[1]?.trim() || null,
    country_code: /\bNepal\b/i.test(report.location) ? 'NP' : 'IN',
  };
  const result = await request(`${API_BASE}/reports`, { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } });
  return { report: toCommunityReport(result.data), receipt: result.receipt };
}

export async function getMapFeatures(bounds, layer, limit = 500) {
  const params = new URLSearchParams({ ...bounds, layer, limit: String(limit) });
  return request(`${API_BASE}/map/features?${params}`);
}

export async function getForecast(bounds, pageSize = 200) {
  const params = new URLSearchParams({
    observation_type: 'forecast',
    variable: 'precipitation',
    page: '1',
    page_size: String(pageSize),
    ...bounds,
  });
  return request(`${API_BASE}/environmental-data?${params}`);
}
