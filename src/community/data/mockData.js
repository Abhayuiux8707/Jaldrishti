export const demoLocations = [
  { value: 'uttarakhand', label: 'Chamoli, Uttarakhand' },
  { value: 'assam', label: 'Dhemaji, Assam' },
  { value: 'nepal', label: 'Sindhupalchok, Nepal' },
];

export const incidentCategories = [
  { value: 'flooding', label: 'Flooding', icon: 'water' },
  { value: 'flash-flood', label: 'Flash flood', icon: 'flood' },
  { value: 'rising-water', label: 'Rising water', icon: 'trending_up' },
  { value: 'landslide', label: 'Related slope or debris hazard', icon: 'landslide' },
  { value: 'blocked-road', label: 'Flood-related road obstruction', icon: 'block' },
  { value: 'infrastructure', label: 'Flood-related infrastructure damage', icon: 'construction' },
  { value: 'other', label: 'Other', icon: 'more_horiz' },
];

export const alertScenarios = {
  normal: {
    label: 'No simulated alert',
    title: 'No live alert feed is connected',
    message: 'This prototype is not monitoring conditions. Check official local channels for current warnings.',
    severity: 'info',
    source: 'Live source: not connected',
    issued: 'No live issue time',
    updated: 'No live update time',
    why: 'There is no live hazard or location service in this prototype. This is not an all-clear from local authorities.',
    actions: ['Check official local alerts before travelling.', 'Follow directions from local authorities and emergency responders.'],
  },
  advisory: {
    label: 'Advisory demo',
    title: 'Advisory scenario',
    message: 'A demonstration advisory for the selected area. This is sample content, not a real warning.',
    severity: 'warning',
    source: 'Example source: demo scenario only',
    issued: 'Example issue time: 09:00',
    updated: 'Example update time: 09:15',
    why: 'The advisory state is selected in the demo controls so you can preview the alert hierarchy.',
    actions: ['Review your household plan and identify a safe route.', 'Monitor official sources for current guidance.'],
  },
  warning: {
    label: 'Warning demo',
    title: 'Warning scenario',
    message: 'A demonstration warning for the selected area. This is sample content, not a real warning.',
    severity: 'warning',
    source: 'Example source: demo scenario only',
    issued: 'Example issue time: 09:00',
    updated: 'Example update time: 09:15',
    why: 'The warning state is selected in the demo controls so you can preview an elevated alert.',
    actions: ['Move away from floodwater and unstable slopes.', 'If authorities direct evacuation, use their instructions and routes.'],
  },
  critical: {
    label: 'Critical demo',
    title: 'Critical scenario',
    message: 'Critical demonstration state. This is not an actual emergency notification.',
    severity: 'error',
    source: 'Example source: demo scenario only',
    issued: 'Example issue time: 09:00',
    updated: 'Example update time: 09:15',
    why: 'The critical state is selected in the demo controls so you can preview the highest-severity treatment.',
    actions: ['This prototype cannot issue emergency instructions.', 'Contact local emergency services and follow verified official guidance.'],
  },
};

export const demoReports = [
  {
    id: 'demo-101', category: 'rising-water', location: 'Near a river crossing · Chamoli, Uttarakhand',
    description: 'Example of a community note about rising water near a crossing.', status: 'under_verification',
    source: 'Sample community report', updated: 'Example · 20 Nov, 09:10', verified: false,
  },
  {
    id: 'demo-102', category: 'blocked-road', location: 'Mountain road · Chamoli, Uttarakhand',
    description: 'Example report of a road obstruction after rainfall.', status: 'queued',
    source: 'Sample community report', updated: 'Example · 19 Nov, 17:40', verified: false,
  },
  {
    id: 'demo-103', category: 'flooding', location: 'Low-lying area · Dhemaji, Assam',
    description: 'Example report of water entering a low-lying area.', status: 'verified',
    source: 'Sample community report', updated: 'Example · 18 Nov, 14:25', verified: true,
  },
  {
    id: 'demo-104', category: 'landslide', location: 'Slope-side settlement · Sindhupalchok, Nepal',
    description: 'Example report of debris on a local path.', status: 'resolved',
    source: 'Sample community report', updated: 'Example · 17 Nov, 11:05', verified: true,
  },
  {
    id: 'demo-105', category: 'infrastructure', location: 'Bridge approach · Dhemaji, Assam',
    description: 'Example report of visible infrastructure damage.', status: 'sent',
    source: 'Sample community report', updated: 'Example · 16 Nov, 08:30', verified: false,
  },
  {
    id: 'demo-106', category: 'other', location: 'Community area · Sindhupalchok, Nepal',
    description: 'Example report awaiting community review.', status: 'draft',
    source: 'Sample community report', updated: 'Example · 15 Nov, 16:20', verified: false,
  },
];

export const reportStatuses = {
  draft: { label: 'Draft · demo', tone: 'neutral', description: 'A sample report saved as a draft.' },
  saved_local: { label: 'Saved locally · demo', tone: 'info', description: 'Stored only in this browser on this device.' },
  queued: { label: 'Queued · simulated', tone: 'warning', description: 'Queue state shown for demonstration; nothing is being sent.' },
  sent: { label: 'Sent / received · simulated', tone: 'info', description: 'Delivery state shown for demonstration; no authority received this report.' },
  under_verification: { label: 'Under verification · demo', tone: 'warning', description: 'A review state in the sample data; no real verification is taking place.' },
  verified: { label: 'Verified · demo', tone: 'success', description: 'A sample verification state; it does not confirm a real incident.' },
  resolved: { label: 'Resolved · demo', tone: 'success', description: 'A sample resolution state; it does not confirm a real incident.' },
  backend_received: { label: 'Received by platform', tone: 'info', description: 'The JALDRISHTI API persisted this report. Receipt is not verification or a response notification.' },
  backend_under_review: { label: 'Under review', tone: 'warning', description: 'An authorised reviewer has begun a review. This does not establish that the incident is verified.' },
  backend_verified: { label: 'Human verified', tone: 'success', description: 'An authorised human reviewer recorded a verification decision.' },
  backend_rejected: { label: 'Not verified', tone: 'neutral', description: 'An authorised reviewer recorded a rejection decision.' },
  backend_needs_information: { label: 'More information requested', tone: 'warning', description: 'An authorised reviewer requested more information.' },
  backend_duplicate: { label: 'Marked duplicate', tone: 'neutral', description: 'An authorised reviewer linked this report as a duplicate.' },
};

export const statusSequence = ['draft', 'saved_local', 'queued', 'sent', 'under_verification', 'verified', 'resolved'];

export const mapMarkers = [
  { id: 'm1', type: 'report', category: 'rising-water', location: 'Chamoli, Uttarakhand', label: 'Rising water report', source: 'Sample community report' },
  { id: 'm2', type: 'hazard', category: 'landslide', location: 'Sindhupalchok, Nepal', label: 'Landslide scenario', source: 'Demo scenario only' },
  { id: 'm3', type: 'report', category: 'blocked-road', location: 'Dhemaji, Assam', label: 'Blocked road report', source: 'Sample community report' },
  { id: 'm4', type: 'safe', category: 'safe-location', location: 'Example safe location', label: 'Safe location marker', source: 'Placeholder; not verified' },
];

export const safetyGuides = {
  flood: {
    label: 'Flood safety',
    before: [
      'Identify a safe place and route using current local authority guidance.',
      'Keep essential documents and medicines protected and easy to reach.',
      'Keep a charged phone and follow official warnings; do not rely on this demo for alerts.',
    ],
    during: [
      'Follow evacuation instructions from local authorities.',
      'Do not walk or drive through floodwater; it may be fast-moving, contaminated, or electrically dangerous.',
      'Keep children away from floodwater and stay away from fallen power lines.',
    ],
    after: [
      'Do not return to affected areas until local authorities say it is safe.',
      'Avoid damaged electrical equipment and food or water affected by floodwater.',
      'Watch for debris and report urgent hazards through verified local channels.',
    ],
  },
  landslide: {
    label: 'Landslide safety',
    before: [
      'During prolonged or intense rain, stay alert in steep or landslide-prone areas.',
      'Know where to get local official warnings and how to contact local responders.',
      'Plan where to move if local authorities advise evacuation.',
    ],
    during: [
      'Move away from the path of moving soil, rocks, or debris if you can do so safely.',
      'Warn nearby people and contact local emergency responders when safe.',
      'If you cannot move away, seek a strong, safe place and protect your head.',
    ],
    after: [
      'Do not enter the affected area; further movement may occur.',
      'Follow directions from local authorities and trained rescue teams.',
      'Help others only when it is safe to do so; do not put yourself in danger.',
    ],
  },
};

export const checklistItems = [
  { id: 'contacts', label: 'Write down important family and local contact details.' },
  { id: 'documents', label: 'Keep key documents protected from water.' },
  { id: 'medicines', label: 'Check that essential medicines are easy to reach.' },
  { id: 'route', label: 'Identify a safe place and route with local guidance.' },
  { id: 'supplies', label: 'Prepare drinking water, ready-to-eat food, and a torch.' },
];

export const demoContacts = [
  { name: 'Local emergency services', detail: 'Contact details vary by area.', note: 'Number not verified for this demo.' },
  { name: 'District disaster control room', detail: 'Use the official district contact directory.', note: 'No district number is connected.' },
  { name: 'Community response contact', detail: 'Add a verified local contact before launch.', note: 'Placeholder only.' },
];

export const assistantSuggestions = [
  'What should I prepare before heavy rain?',
  'What should I do if water is rising nearby?',
  'How can I report a blocked road?',
];

export const guidanceSources = [
  { label: 'NDRF Flood safety pamphlet (PDF)', url: 'https://ndrf.gov.in/sites/default/files/English%20SSP.pdf' },
  { label: 'NDRF Community Awareness Programme (flood and landslide safety)', url: 'https://ndrf.gov.in/sites/default/files/English%20CAP.pdf' },
  { label: 'NDMA SACHET alert portal', url: 'https://sachet.ndma.gov.in/' },
  { label: 'Nepal NDRRMA', url: 'https://ndrrma.gov.np/en' },
];
