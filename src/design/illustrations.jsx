import React, { useState } from 'react';
import { BatteryCharging, FileText, Pill, Radio, Zap } from 'lucide-react';

/* Flat, friendly scene illustrations drawn in SVG so they load offline and stay crisp on any screen.
   Each scene is built from a few shapes (sky, land, water, house, person, signs). A real photo placed in
   /public/images/... replaces a scene automatically — see public/images/README.md. */

const P = { sky: '#dff1f8', skyStorm: '#c9d6e3', land: '#9fd18b', land2: '#7cbf6a', hill: '#8a9a5b', earth: '#b88a5a', earth2: '#8f6640', water: '#2f9fd0', water2: '#1b7db0', mud: '#a9824f', roof: '#e2574c', wall: '#fff4e2', door: '#7a4b2a', skin: '#f2c19a', shirt: '#2a6fdb', shirt2: '#f59e0b', ink: '#1d2b36', red: '#e5484d', green: '#2fa36b', cloud: '#ffffff', cloudDark: '#8a9bb0', road: '#5c6670' };

const Sky = ({ storm }) => <rect width="200" height="140" fill={storm ? P.skyStorm : P.sky} />;
const Land = ({ y = 104, c = P.land }) => <rect y={y} width="200" height={140 - y} fill={c} />;
const Sun = () => <circle cx="168" cy="26" r="12" fill="#ffd166" />;
const Cloud = ({ x, y, s = 1, dark }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill={dark ? P.cloudDark : P.cloud}><ellipse cx="0" cy="0" rx="18" ry="10" /><ellipse cx="14" cy="-6" rx="13" ry="11" /><ellipse cx="28" cy="1" rx="14" ry="9" /></g>;
const Rain = ({ x, y, w = 50, n = 7 }) => <g stroke="#4aa3d6" strokeWidth="2.2" strokeLinecap="round">{Array.from({ length: n }, (_, i) => <line key={i} x1={x + (i * w) / n} y1={y + (i % 2) * 6} x2={x + (i * w) / n - 4} y2={y + 10 + (i % 2) * 6} />)}</g>;
const Water = ({ y, c = P.water, op = 0.9 }) => <path d={`M0 ${y} q12 -5 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V140 H0Z`} fill={c} opacity={op} />;
const House = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="0" y="14" width="36" height="28" fill={P.wall} /><path d="M-4 16 18 -2 40 16Z" fill={P.roof} /><rect x="14" y="26" width="9" height="16" fill={P.door} /><rect x="4" y="20" width="7" height="7" fill="#9fd3ea" /><rect x="26" y="20" width="7" height="7" fill="#9fd3ea" /></g>;
const Person = ({ x, y, s = 1, c = P.shirt, wave, run }) => <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
  <circle cx="0" cy="-26" r="5.5" fill={P.skin} />
  <path d="M0 -20 V-6" stroke={c} strokeWidth="7" />
  <path d={run ? 'M0 -6 L-6 6 M0 -6 L7 4' : 'M0 -6 L-4 6 M0 -6 L4 6'} stroke={P.ink} strokeWidth="3.4" />
  <path d={wave ? 'M0 -17 L-8 -28 M0 -17 L8 -12' : run ? 'M0 -17 L-8 -10 M0 -17 L8 -22' : 'M0 -17 L-7 -9 M0 -17 L7 -9'} stroke={P.skin} strokeWidth="3" />
</g>;
const Tree = ({ x, y, s = 1, tilt = 0 }) => <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}><rect x="-2" y="-6" width="4" height="14" fill={P.door} /><circle cx="0" cy="-14" r="11" fill={P.land2} /></g>;
const Hill = ({ d, c = P.hill }) => <path d={d} fill={c} />;
const Rock = ({ x, y, r = 6 }) => <path d={`M${x - r} ${y} l${r * 0.4} ${-r} l${r} ${-r * 0.3} l${r * 0.7} ${r * 0.8} l${-r * 0.3} ${r * 0.5}Z`} fill="#7d7268" stroke="#5e554d" strokeWidth="1" />;
const Arrow = ({ d, c = P.green }) => <g><path d={d} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeDasharray="1 8" /></g>;
const Badge = ({ x, y, ok }) => <g transform={`translate(${x} ${y})`}><circle r="12" fill={ok ? P.green : P.red} stroke="#fff" strokeWidth="2.5" /><path d={ok ? 'M-5 0 l3.5 4 l7 -8' : 'M-5 -5 l10 10 M5 -5 l-10 10'} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></g>;
const Car = ({ x, y }) => <g transform={`translate(${x} ${y})`}><rect x="0" y="-10" width="34" height="11" rx="3" fill={P.shirt2} /><path d="M6 -10 l5 -7 h12 l5 7Z" fill="#fdba4d" /><circle cx="8" cy="2" r="4" fill={P.ink} /><circle cx="26" cy="2" r="4" fill={P.ink} /></g>;
const Bag = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-14" y="-18" width="28" height="30" rx="6" fill="#f59e0b" /><rect x="-9" y="-24" width="18" height="9" rx="4" fill="none" stroke="#b45309" strokeWidth="3" /><rect x="-9" y="-6" width="18" height="10" rx="2" fill="#fbbf24" /></g>;
const Icon = ({ as: I, x, y, s = 22, c = P.ink }) => <I x={x} y={y} width={s} height={s} color={c} strokeWidth={2} />;
const Road = ({ y = 112 }) => <g><rect y={y} width="200" height="16" fill={P.road} /><path d={`M0 ${y + 8} H200`} stroke="#fff" strokeWidth="2" strokeDasharray="10 8" /></g>;

const SCENES = {
  flood: <><Sky storm /><Cloud x={30} y={22} dark /><Rain x={20} y={34} w={60} /><Land y={98} /><House x={78} y={60} /><Tree x={150} y={98} /><Water y={92} /></>,
  'flash-flood': <><Sky storm /><Hill d="M0 70 L60 30 L95 72 L140 26 L200 66 V140 H0Z" /><path d="M95 72 C100 90 90 104 70 120 L120 120 C112 104 112 88 95 72Z" fill={P.mud} /><Water y={112} c={P.mud} /><Cloud x={130} y={20} dark s={1.1} /><Rain x={122} y={32} w={60} /><Person x={170} y={110} run c={P.shirt2} /><Arrow d="M150 108 Q170 80 186 70" /></>,
  'rising-water': <><Sky /><Land y={96} /><Water y={100} /><rect x="96" y="40" width="8" height="70" fill="#fff" stroke={P.ink} strokeWidth="1.5" />{[0, 1, 2, 3, 4].map((i) => <line key={i} x1="96" x2="104" y1={50 + i * 12} y2={50 + i * 12} stroke={i < 2 ? P.red : P.ink} strokeWidth="2" />)}<path d="M120 90 v-28 m-7 8 l7 -8 l7 8" stroke={P.red} strokeWidth="4" fill="none" strokeLinecap="round" /><Tree x={40} y={96} /></>,
  landslide: <><Sky storm /><Hill d="M0 30 L80 30 L170 120 L0 120Z" c={P.hill} /><path d="M70 40 C110 60 120 90 175 122 L120 124 C100 100 90 80 62 52Z" fill={P.earth} /><Rock x={130} y={104} r={9} /><Rock x={150} y={116} r={7} /><Rock x={105} y={88} r={6} /><Tree x={60} y={42} tilt={-25} /><Land y={120} c={P.land2} /><Cloud x={150} y={24} dark /></>,
  'blocked-road': <><Sky /><Hill d="M0 40 L70 34 L120 108 L0 108Z" /><Road y={108} /><Rock x={92} y={114} r={10} /><Rock x={112} y={116} r={8} /><Rock x={80} y={118} r={6} /><Car x={150} y={118} /><Badge x={170} y={92} /></>,
  infrastructure: <><Sky /><Water y={110} /><path d="M0 84 H80 L92 96 M110 88 L122 84 H200" stroke="#6b7280" strokeWidth="8" fill="none" /><rect x="30" y="84" width="6" height="40" fill="#6b7280" /><rect x="160" y="84" width="6" height="40" fill="#6b7280" /><Badge x={100} y={60} /></>,
  'heavy-rain': <><Sky storm /><Cloud x={40} y={30} dark s={1.3} /><Cloud x={120} y={26} dark s={1.2} /><Rain x={30} y={44} w={140} n={16} /><Land y={110} /><Water y={116} op={0.6} /><Person x={100} y={110} c={P.shirt2} /></>,
  'people-at-risk': <><Sky storm /><House x={70} y={50} s={1.3} /><Person x={94} y={52} wave c={P.shirt2} /><Water y={96} /><Rain x={120} y={20} w={60} /></>,
  people: <><Sky storm /><House x={70} y={50} s={1.3} /><Person x={94} y={52} wave c={P.shirt2} /><Water y={96} /><Rain x={120} y={20} w={60} /></>,
  other: <><Sky /><Land y={104} /><circle cx="100" cy="66" r="26" fill="#fff" stroke={P.ink} strokeWidth="3" /><text x="100" y="78" textAnchor="middle" fontSize="34" fontWeight="700" fill={P.ink}>?</text></>,
  // Prepare scenes
  'higher-ground': <><Sky /><Hill d="M90 120 L160 40 L200 40 V120Z" c={P.land2} /><House x={150} y={2} s={0.9} /><Water y={104} /><Person x={70} y={110} run /><Arrow d="M84 98 Q120 70 150 50" /><Badge x={182} y={22} ok /></>,
  'go-bag': <><Sky /><Land y={110} /><Bag x={100} y={88} s={1.6} /><Icon as={Pill} x={30} y={50} s={26} c={P.red} /><Icon as={FileText} x={150} y={46} s={26} /><Icon as={BatteryCharging} x={146} y={86} s={24} c={P.green} /><Icon as={Radio} x={28} y={88} s={24} /></>,
  'family-plan': <><Sky /><Land y={104} /><Person x={70} y={104} c={P.shirt2} /><Person x={92} y={104} /><Person x={112} y={104} s={0.75} c={P.green} /><rect x="130" y="58" width="44" height="30" rx="4" fill="#fff" stroke={P.ink} strokeWidth="2" /><path d="M152 88 v16" stroke={P.ink} strokeWidth="3" /><text x="152" y="78" textAnchor="middle" fontSize="11" fontWeight="700" fill={P.ink}>MEET</text></>,
  'valuables-up': <><rect width="200" height="140" fill="#f6efe4" /><rect x="40" y="40" width="120" height="6" fill={P.door} /><rect x="60" y="22" width="22" height="18" fill="#60a5fa" /><rect x="96" y="26" width="26" height="14" fill="#f59e0b" /><Water y={110} op={0.6} /><path d="M140 100 v-40 m-7 8 l7 -8 l7 8" stroke={P.green} strokeWidth="4" fill="none" strokeLinecap="round" /></>,
  'no-crossing': <><Sky /><Land y={100} /><Water y={96} /><path d="M0 110 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" strokeWidth="2" fill="none" opacity=".7" /><Person x={60} y={104} /><Car x={120} y={110} /><Badge x={170} y={50} /></>,
  'power-off': <><rect width="200" height="140" fill="#f6efe4" /><rect x="76" y="30" width="48" height="70" rx="6" fill="#fff" stroke={P.ink} strokeWidth="3" /><rect x="90" y="50" width="20" height="30" rx="3" fill={P.ink} /><rect x="92" y="66" width="16" height="12" rx="2" fill={P.red} /><Icon as={Zap} x={136} y={34} s={28} c="#f59e0b" /><Water y={116} op={0.6} /></>,
  'avoid-river': <><Sky /><Land y={90} /><path d="M0 104 C60 96 120 116 200 104 V124 C120 136 60 116 0 124Z" fill={P.water} /><Person x={150} y={84} /><Arrow d="M140 78 L120 50" /><Badge x={60} y={70} /></>,
  'wait-official': <><Sky /><Land y={106} /><House x={30} y={64} /><Icon as={Radio} x={120} y={46} s={46} /><path d="M176 52 q8 14 0 28 M184 46 q12 20 0 40" stroke={P.ink} strokeWidth="3" fill="none" strokeLinecap="round" /></>,
  'avoid-floodwater': <><Sky /><Water y={90} c={P.mud} /><circle cx="70" cy="112" r="8" fill="#3d3d3d" /><path d="M120 104 l8 -10 l6 8" stroke="#5e554d" strokeWidth="4" fill="none" /><Badge x={150} y={50} /></>,
  'clean-water': <><rect width="200" height="140" fill="#eaf6fb" /><path d="M70 60 h60 v50 a10 10 0 0 1 -10 10 h-40 a10 10 0 0 1 -10 -10Z" fill="#9ca3af" /><path d="M100 30 c8 10 12 16 12 22 a12 12 0 0 1 -24 0 c0 -6 4 -12 12 -22Z" fill={P.water} /><path d="M80 52 q4 -8 0 -14 M120 52 q4 -8 0 -14" stroke="#9ca3af" strokeWidth="3" fill="none" /><Badge x={160} y={40} ok /></>,
  'photo-damage': <><rect width="200" height="140" fill="#f6efe4" /><House x={40} y={56} /><path d="M50 82 l10 6 l-4 10" stroke={P.ink} strokeWidth="2" fill="none" /><rect x="110" y="50" width="56" height="40" rx="8" fill={P.ink} /><circle cx="138" cy="70" r="11" fill="#9fd3ea" stroke="#fff" strokeWidth="3" /><rect x="118" y="44" width="14" height="8" rx="2" fill={P.ink} /></>,
  'listen-roar': <><Sky storm /><Hill d="M0 60 L70 30 L120 70 L200 40 V140 H0Z" /><path d="M120 70 C110 90 100 110 90 140 H130 C130 110 125 90 120 70Z" fill={P.mud} /><path d="M150 76 q8 8 0 16 M158 70 q14 14 0 28" stroke={P.ink} strokeWidth="3" fill="none" strokeLinecap="round" /><Person x={176} y={98} run c={P.shirt2} /></>,
  cracks: <><rect width="200" height="140" fill="#f6efe4" /><rect x="40" y="20" width="120" height="100" fill={P.wall} stroke={P.ink} strokeWidth="2" /><path d="M90 20 l-8 22 l12 12 l-10 22 l8 18" stroke={P.ink} strokeWidth="3" fill="none" /><Tree x={176} y={118} tilt={18} s={0.8} /></>,
  'move-across': <><Sky storm /><Hill d="M0 20 L60 20 L200 130 L0 130Z" c={P.hill} /><path d="M50 26 C80 50 90 80 120 130 H150 C120 80 100 50 70 24Z" fill={P.earth} /><Person x={36} y={96} run /><Arrow d="M48 88 L4 72" /><Badge x={150} y={40} ok /></>,
  'clear-drains': <><Sky /><Land y={92} /><rect x="60" y="92" width="80" height="20" fill="#6b7280" /><path d="M60 102 h80" stroke="#9ca3af" strokeWidth="4" strokeDasharray="6 6" /><Water y={118} op={0.7} /><Person x={40} y={92} /></>,
  'stay-indoors': <><Sky storm /><Cloud x={30} y={24} dark s={1.2} /><Rain x={20} y={40} w={60} /><path d="M120 10 l-10 26 h10 l-6 22 l18 -30 h-10 l8 -18Z" fill="#facc15" /><Land y={106} /><House x={110} y={64} s={1.2} /></>,
};

const ALIAS = { flooding: 'flood', 'heavy-rainfall-impact': 'heavy-rain' };
export function Scene({ name, className, title }) {
  const scene = SCENES[ALIAS[name] ?? name] ?? SCENES.other;
  return <svg className={className} viewBox="0 0 200 140" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} preserveAspectRatio="xMidYMid slice">{scene}</svg>;
}

/** Shows /images/<path> if the file exists, otherwise the illustrated scene. */
export function Visual({ photo, scene, className, alt }) {
  const [failed, setFailed] = useState(!photo);
  if (failed) return <Scene name={scene} className={className} title={alt} />;
  return <img className={className} src={`/images/${photo}`} alt={alt ?? ''} loading="lazy" onError={() => setFailed(true)} style={{ objectFit: 'cover' }} />;
}

export const SCENE_NAMES = Object.keys(SCENES);
