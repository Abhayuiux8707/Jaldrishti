/* General public-safety guidance, written in plain language and aligned with widely published NDMA / NDRF
   flood and landslide advice. It is not location-specific and never overrides instructions from local authorities.
   Content status: draft for review by the district disaster management authority before public launch. */
import { AlertOctagon, CloudRain, Mountain, Waves } from 'lucide-react';

export const CONTENT_STATUS = 'General guidance · pending review by a disaster-management authority';

export const OFFICIAL_LINKS = [
  { label: 'National Disaster Management Authority (NDMA)', href: 'https://ndma.gov.in/' },
  { label: 'National Disaster Response Force (NDRF)', href: 'https://ndrf.gov.in/' },
  { label: 'India Meteorological Department (IMD)', href: 'https://mausam.imd.gov.in/' },
  { label: 'Nepal Disaster Risk Reduction Portal (BIPAD)', href: 'https://bipadportal.gov.np/' },
];

/* Publicly listed national numbers. They must be confirmed with the district before launch; local numbers vary. */
export const EMERGENCY_NUMBERS = [
  { number: '112', label: 'Emergency Response Support System', where: 'India · police, fire, ambulance', primary: true },
  { number: '1078', label: 'NDMA disaster helpline', where: 'India' },
  { number: '100', label: 'Nepal Police', where: 'Nepal' },
];

export const HAZARDS = [
  {
    id: 'flood', label: 'Flood', icon: Waves,
    phases: {
      before: ['Know the higher ground near your home, school and work, and two ways to reach it.', 'Keep documents, medicines and phone chargers in a waterproof bag you can grab quickly.', 'Agree a meeting place and one out-of-area contact with your family.', 'Move valuables, food and fuel to upper shelves or floors when heavy rain is forecast.'],
      during: ['Move to higher ground when water starts rising or when authorities tell you to leave.', 'Do not walk, swim or drive through moving water — shallow, fast water can knock adults off their feet and sweep vehicles away.', 'Switch off electricity at the main switch if water is entering and it is safe to reach.', 'Stay away from riverbanks, drains and culverts; currents there are strongest.'],
      after: ['Return home only when authorities say it is safe.', 'Avoid floodwater — it may be contaminated or hide open drains and debris.', 'Drink boiled or treated water until supplies are declared safe.', 'Photograph damage before cleaning up, for relief and insurance claims.'],
    },
  },
  {
    id: 'flash-flood', label: 'Flash flood', icon: AlertOctagon,
    phases: {
      before: ['Learn whether your home or route is near a stream, gully or narrow valley that can flood within minutes.', 'Watch for very heavy rain upstream even if it is not raining where you are.', 'Keep a go-bag ready during the monsoon.'],
      during: ['If you hear a roar upstream, see water rising quickly or turning muddy with debris, climb to higher ground immediately — do not wait for a warning.', 'Never cross a stream or causeway that has water flowing over it.', 'If your vehicle is surrounded by rising water, leave it and move to higher ground if you can do so safely.'],
      after: ['Expect more surges: stay away from channels until the rain upstream has stopped.', 'Report blocked roads and damaged bridges so others can avoid them.'],
    },
  },
  {
    id: 'landslide', label: 'Landslide', icon: Mountain,
    phases: {
      before: ['Look for warning signs near your home: new cracks in walls or ground, tilting trees or poles, doors that suddenly jam, springs or seepage appearing.', 'Avoid building or sheltering at the base of steep slopes or at the mouth of drainage channels.'],
      during: ['If you hear rumbling or see trees, rocks or mud moving, move away from the path of the slide quickly, across the slope rather than straight down.', 'Stay alert during long, heavy rain — most landslides follow intense or prolonged rainfall.', 'Avoid travelling on hill roads during heavy rain if you can.'],
      after: ['Stay away from the slide area; further slides are common.', 'Report blocked roads, broken lines and damaged structures.', 'Watch for flooding — landslides can block streams and release water later.'],
    },
  },
  {
    id: 'heavy-rain', label: 'Heavy rain', icon: CloudRain,
    phases: {
      before: ['Clear drains and gutters around your home.', 'Check the forecast before travelling in hill areas.'],
      during: ['Avoid underpasses and low-lying roads that collect water.', 'Stay indoors during intense rain and lightning.'],
      after: ['Watch for weakened walls, slopes and trees.', 'Report waterlogging and blocked drains.'],
    },
  },
];

export const KIT = [
  { id: 'water', label: 'Drinking water for 3 days', group: 'Essentials' },
  { id: 'food', label: 'Dry food that needs no cooking', group: 'Essentials' },
  { id: 'meds', label: 'Regular medicines and prescriptions', group: 'Essentials' },
  { id: 'firstaid', label: 'First-aid kit', group: 'Essentials' },
  { id: 'torch', label: 'Torch with spare batteries', group: 'Power & light' },
  { id: 'powerbank', label: 'Charged power bank and cable', group: 'Power & light' },
  { id: 'radio', label: 'Battery radio for official updates', group: 'Power & light' },
  { id: 'docs', label: 'Copies of ID, ration and bank documents in a waterproof bag', group: 'Documents' },
  { id: 'cash', label: 'Some cash in small notes', group: 'Documents' },
  { id: 'contacts', label: 'Written list of family and emergency phone numbers', group: 'Documents' },
  { id: 'whistle', label: 'Whistle to signal for help', group: 'Safety' },
  { id: 'clothes', label: 'Warm clothes, rain cover and sturdy footwear', group: 'Safety' },
  { id: 'hygiene', label: 'Soap, sanitary items and masks', group: 'Safety' },
];

export const FAQ = [
  { q: 'Is a report the same as calling for help?', a: 'No. A report shares what you see with the authorities who review it. If anyone is in danger right now, call 112 (India) or 100 (Nepal) first.' },
  { q: 'What happens after I send a report?', a: 'The server confirms it has received the report and gives you a reference number. An authority reviewer then checks it and marks it verified, not confirmed or needing more information. Separately, they record what action is being taken. You can follow both in My reports.' },
  { q: 'Can I report without an account?', a: 'Yes. Reporting is anonymous. Your reports are remembered on this device only, so other devices will not show them.' },
  { q: 'What if I have no signal?', a: 'You can still fill in a report. It waits safely on this device and is sent automatically when the connection returns. It is only marked "Received" after the server confirms it.' },
  { q: 'Who can see my location?', a: 'Authority reviewers see the location you share. The public map shows report locations rounded to about 100 metres, and never shows who sent them.' },
  { q: 'Does “no alert” mean my area is safe?', a: 'No. Official warning feeds are not connected to JALDRISHTI yet. Always follow local authorities, radio and official channels.' },
];
