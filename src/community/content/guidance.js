/* General public-safety guidance, written in plain language and aligned with widely published NDMA / NDRF
   flood and landslide advice. It is not location-specific and never overrides instructions from local authorities.
   Content status: draft for review by the district disaster management authority before public launch. */
import { AlertOctagon, Banknote, BatteryCharging, CloudRain, Cross, Droplet, FileText, Flashlight, Megaphone, Mountain, Phone, Pill, Radio, Shirt, Soup, SprayCan, Waves } from 'lucide-react';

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

/* Each tip: t = short instruction (shown big), d = one supporting line, scene = illustration, photo = optional real image. */
const tip = (t, d, scene, photo) => ({ t, d, scene, photo });
export const HAZARDS = [
  {
    id: 'flood', label: 'Flood', icon: Waves, scene: 'flood',
    phases: {
      before: [tip('Know your high ground', 'Find two safe routes from home, school and work.', 'higher-ground'), tip('Pack a go-bag', 'Documents, medicines and a charger in a waterproof bag.', 'go-bag'), tip('Make a family plan', 'Agree a meeting place and one contact outside the area.', 'family-plan'), tip('Lift valuables up', 'Move food, fuel and valuables to high shelves when rain is forecast.', 'valuables-up')],
      during: [tip('Go to higher ground', 'Leave when water rises or authorities tell you to.', 'higher-ground'), tip('Never cross moving water', 'Ankle-deep fast water can knock you down and sweep cars away.', 'no-crossing'), tip('Switch off the power', 'Turn off the main switch if water is coming in and it is safe.', 'power-off'), tip('Stay away from rivers', 'Banks, drains and culverts have the strongest currents.', 'avoid-river')],
      after: [tip('Wait for the all-clear', 'Go home only when authorities say it is safe.', 'wait-official'), tip('Avoid floodwater', 'It can be dirty and hide open drains and debris.', 'avoid-floodwater'), tip('Drink safe water', 'Boil or treat water until supplies are declared safe.', 'clean-water'), tip('Photograph damage', 'Take photos before cleaning, for relief claims.', 'photo-damage')],
    },
  },
  {
    id: 'flash-flood', label: 'Flash flood', icon: AlertOctagon, scene: 'flash-flood',
    phases: {
      before: [tip('Know if you are in a channel', 'Streams, gullies and narrow valleys can flood in minutes.', 'avoid-river'), tip('Watch rain upstream', 'Heavy rain far away can still reach you.', 'stay-indoors'), tip('Keep a go-bag ready', 'All through the monsoon.', 'go-bag')],
      during: [tip('Hear a roar? Climb now', 'Rising, muddy water with debris means go up — don’t wait.', 'listen-roar'), tip('Never cross a flooded causeway', 'Water over a road is stronger than it looks.', 'no-crossing'), tip('Leave a trapped vehicle', 'If water surrounds your car, get out and go higher if safe.', 'higher-ground')],
      after: [tip('Expect more surges', 'Stay away from channels until upstream rain stops.', 'avoid-river'), tip('Report blocked roads', 'Help others avoid damaged roads and bridges.', 'blocked-road')],
    },
  },
  {
    id: 'landslide', label: 'Landslide', icon: Mountain, scene: 'landslide',
    phases: {
      before: [tip('Look for warning signs', 'New cracks, tilting trees or poles, jammed doors, new springs.', 'cracks'), tip('Don’t shelter below slopes', 'Avoid the foot of steep slopes and drainage channels.', 'landslide')],
      during: [tip('Move across, not down', 'Get out of the slide’s path sideways, quickly.', 'move-across'), tip('Be alert in long rain', 'Most landslides follow heavy or prolonged rain.', 'stay-indoors'), tip('Avoid hill roads', 'Don’t travel in heavy rain if you can wait.', 'blocked-road')],
      after: [tip('Keep away from the slide', 'More slides often follow.', 'landslide'), tip('Report damage', 'Blocked roads, broken lines and damaged buildings.', 'blocked-road'), tip('Watch for flooding', 'A slide can dam a stream and release water later.', 'flash-flood')],
    },
  },
  {
    id: 'heavy-rain', label: 'Heavy rain', icon: CloudRain, scene: 'heavy-rain',
    phases: {
      before: [tip('Clear your drains', 'Keep gutters and drains around your home open.', 'clear-drains'), tip('Check the forecast', 'Before travelling in the hills.', 'stay-indoors')],
      during: [tip('Avoid underpasses', 'Low roads fill with water fast.', 'no-crossing'), tip('Stay indoors', 'During intense rain and lightning.', 'stay-indoors')],
      after: [tip('Check walls and slopes', 'Rain weakens walls, slopes and trees.', 'cracks'), tip('Report waterlogging', 'Blocked drains and flooded streets.', 'flood')],
    },
  },
];

export const KIT = [
  { id: 'water', icon: Droplet, label: 'Drinking water for 3 days', group: 'Essentials' },
  { id: 'food', icon: Soup, label: 'Dry food that needs no cooking', group: 'Essentials' },
  { id: 'meds', icon: Pill, label: 'Regular medicines and prescriptions', group: 'Essentials' },
  { id: 'firstaid', icon: Cross, label: 'First-aid kit', group: 'Essentials' },
  { id: 'torch', icon: Flashlight, label: 'Torch with spare batteries', group: 'Power & light' },
  { id: 'powerbank', icon: BatteryCharging, label: 'Charged power bank and cable', group: 'Power & light' },
  { id: 'radio', icon: Radio, label: 'Battery radio for official updates', group: 'Power & light' },
  { id: 'docs', icon: FileText, label: 'Copies of ID, ration and bank documents in a waterproof bag', group: 'Documents' },
  { id: 'cash', icon: Banknote, label: 'Some cash in small notes', group: 'Documents' },
  { id: 'contacts', icon: Phone, label: 'Written list of family and emergency phone numbers', group: 'Documents' },
  { id: 'whistle', icon: Megaphone, label: 'Whistle to signal for help', group: 'Safety' },
  { id: 'clothes', icon: Shirt, label: 'Warm clothes, rain cover and sturdy footwear', group: 'Safety' },
  { id: 'hygiene', icon: SprayCan, label: 'Soap, sanitary items and masks', group: 'Safety' },
];

export const FAQ = [
  { q: 'Is a report the same as calling for help?', a: 'No. A report shares what you see with the authorities who review it. If anyone is in danger right now, call 112 (India) or 100 (Nepal) first.' },
  { q: 'What happens after I send a report?', a: 'The server confirms it has received the report and gives you a reference number. An authority reviewer then checks it and marks it verified, not confirmed or needing more information. Separately, they record what action is being taken. You can follow both in My reports.' },
  { q: 'Can I report without an account?', a: 'Yes. Reporting is anonymous. Your reports are remembered on this device only, so other devices will not show them.' },
  { q: 'What if I have no signal?', a: 'You can still fill in a report. It waits safely on this device and is sent automatically when the connection returns. It is only marked "Received" after the server confirms it.' },
  { q: 'Who can see my location?', a: 'Authority reviewers see the location you share. The public map shows report locations rounded to about 100 metres, and never shows who sent them.' },
  { q: 'Does “no alert” mean my area is safe?', a: 'No. Official warning feeds are not connected to JALDRISHTI yet. Always follow local authorities, radio and official channels.' },
];
