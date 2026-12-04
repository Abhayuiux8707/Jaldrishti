/* Hotspot detection with DBSCAN (density-based clustering): groups reports that are close in space.
   Runs in the browser on report coordinates only. It highlights where reports concentrate — it is not a risk score. */
const R = 6371;
export function distanceKm(a, b) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180; const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function findHotspots(points, { epsKm = 8, minPoints = 2 } = {}) {
  const label = new Array(points.length).fill(undefined); let cluster = 0;
  const neighbours = (i) => points.map((_, j) => j).filter((j) => distanceKm(points[i], points[j]) <= epsKm);
  points.forEach((_, i) => {
    if (label[i] !== undefined) return;
    const n = neighbours(i);
    if (n.length < minPoints) { label[i] = -1; return; }
    label[i] = cluster; const queue = n.filter((j) => j !== i);
    while (queue.length) {
      const j = queue.shift();
      if (label[j] === -1) label[j] = cluster;
      if (label[j] !== undefined) continue;
      label[j] = cluster; const nj = neighbours(j);
      if (nj.length >= minPoints) queue.push(...nj);
    }
    cluster += 1;
  });
  return Array.from({ length: cluster }, (_, c) => {
    const members = points.filter((_, i) => label[i] === c);
    const lat = members.reduce((s, p) => s + p.lat, 0) / members.length; const lon = members.reduce((s, p) => s + p.lon, 0) / members.length;
    const radiusKm = Math.max(1, ...members.map((p) => distanceKm({ lat, lon }, p)));
    return { id: `hs-${c}`, lat, lon, radiusKm, members };
  }).sort((a, b) => b.members.length - a.members.length);
}
