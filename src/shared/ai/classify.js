/* On-device hazard-type suggestion from a spoken or typed description.
   A transparent weighted-keyword model (English, Hindi and common Hinglish words). It runs offline, never sends
   text anywhere, shows which words it matched, and only *suggests* — the person confirms or changes it. */
const LEXICON = {
  'people-at-risk': { trapped: 3, stuck: 2, injured: 3, help: 1.5, rescue: 3, missing: 2, children: 1, 'cut off': 2, roof: 1.5, फंसे: 3, फँसे: 3, घायल: 3, बचाओ: 3, madad: 2, fase: 3, phanse: 3 },
  'flash-flood': { flash: 3, sudden: 2, suddenly: 2, roar: 2.5, surge: 2.5, 'came down': 1.5, cloudburst: 3, 'cloud burst': 3, बादल: 2, फटा: 2, 'baadal phata': 3, tez: 1.5 },
  'rising-water': { rising: 2.5, 'water level': 3, 'river level': 3, danger: 1, mark: 1, swelling: 2, बढ़: 2, 'pani badh': 3, badh: 1.5 },
  flooding: { flood: 2.5, flooded: 2.5, flooding: 2.5, water: 1, 'knee deep': 2, 'waist deep': 2.5, submerged: 2.5, inundated: 2.5, बाढ़: 3, पानी: 1, baadh: 3, pani: 1 },
  landslide: { landslide: 3, slide: 2, rocks: 2, rock: 1.5, boulder: 2.5, mud: 1.5, debris: 1.5, slope: 2, hill: 1, cracks: 1.5, collapsed: 1, भूस्खलन: 3, मलबा: 2.5, पत्थर: 2, malba: 2.5, pathar: 2 },
  'blocked-road': { road: 1.5, blocked: 2.5, block: 2, highway: 1.5, traffic: 1.5, closed: 1.5, impassable: 2.5, 'nh': 1, रास्ता: 2, सड़क: 2, band: 1.5, jam: 1.5 },
  infrastructure: { bridge: 2.5, building: 2, wall: 1.5, embankment: 2.5, collapsed: 1.5, pole: 1.5, electricity: 1.5, power: 1, wire: 1.5, पुल: 2.5, दीवार: 2, bijli: 1.5, pul: 2.5 },
  'heavy-rainfall-impact': { rain: 1.5, raining: 1.5, waterlogging: 3, drain: 2, drains: 2, overflowing: 2, storm: 1.5, बारिश: 2, नाली: 2, barish: 2 },
};

export function suggestCategory(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  if (t.trim().length < 3) return null;
  const scores = Object.entries(LEXICON).map(([category, words]) => {
    const matched = Object.keys(words).filter((w) => t.includes(w.length <= 3 ? ` ${w} ` : w));
    return { category, score: matched.reduce((s, w) => s + words[w], 0), matched };
  }).sort((a, b) => b.score - a.score);
  const [best, second] = scores;
  if (!best || best.score < 1.5) return null;
  const confidence = Math.min(0.95, best.score / (best.score + (second?.score ?? 0) + 1.5));
  return { category: best.category, confidence: Math.round(confidence * 100) / 100, matched: best.matched.slice(0, 4) };
}
