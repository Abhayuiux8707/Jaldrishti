import React, { useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck, Users } from 'lucide-react';
import { Badge, Card, Field, Progress, Segmented, Tabs } from '../../design/ui.jsx';
import { CONTENT_STATUS, HAZARDS, KIT, OFFICIAL_LINKS } from '../content/guidance.js';
import { PageHead } from '../components/parts.jsx';

const KEY = 'jaldrishti.prepare.v2';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };

export default function PreparePage() {
  const [hazard, setHazard] = useState('flood');
  const [phase, setPhase] = useState('during');
  const [saved, setSaved] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* optional */ } }, [saved]);
  const kit = saved.kit ?? {};
  const plan = saved.plan ?? {};
  const done = KIT.filter((k) => kit[k.id]).length;
  const h = HAZARDS.find((x) => x.id === hazard);
  const groups = [...new Set(KIT.map((k) => k.group))];

  return <div className="stack gap-6" style={{ maxWidth: 920 }}>
    <PageHead eyebrow="Prepare" title="Stay ready">Practical steps for floods, flash floods and landslides. Saved on this device and available offline.</PageHead>

    <Card>
      <div className="card-body stack gap-5">
        <Tabs label="Hazard" value={hazard} onChange={setHazard} tabs={HAZARDS.map((x) => ({ value: x.id, label: x.label, icon: x.icon }))} />
        <Segmented block label="Phase" value={phase} onChange={setPhase} options={[{ value: 'before', label: 'Before' }, { value: 'during', label: 'During' }, { value: 'after', label: 'After' }]} />
        <ol className="stack gap-3" style={{ listStyle: 'none', padding: 0 }}>
          {h.phases[phase].map((tip, i) => <li key={tip} className="row gap-3" style={{ alignItems: 'flex-start' }}>
            <span className="avatar-icon sm tone-brand t-strong" aria-hidden="true">{i + 1}</span><span style={{ paddingTop: 5 }}>{tip}</span>
          </li>)}
        </ol>
        <p className="t-xs t-muted">{CONTENT_STATUS}. Always follow instructions from local authorities.</p>
      </div>
    </Card>

    <div className="grid" style={{ '--min': '320px', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))' }}>
      <Card>
        <div className="card-header"><div className="stack gap-1"><h2 className="card-title">Emergency kit</h2><span className="t-sm t-muted">{done} of {KIT.length} ready</span></div>{done === KIT.length && <Badge tone="success" icon={ShieldCheck}>Complete</Badge>}</div>
        <div className="card-body stack gap-4">
          <Progress value={(done / KIT.length) * 100} label="Emergency kit progress" />
          {groups.map((g) => <fieldset key={g} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="t-eyebrow" style={{ marginBottom: 4 }}>{g}</legend>
            {KIT.filter((k) => k.group === g).map((k) => <label key={k.id} className="check"><input type="checkbox" checked={Boolean(kit[k.id])} onChange={(e) => setSaved((s) => ({ ...s, kit: { ...kit, [k.id]: e.target.checked } }))} /><span className="check-label">{k.label}</span></label>)}
          </fieldset>)}
        </div>
      </Card>
      <div className="stack gap-5">
        <Card>
          <div className="card-header"><div className="stack gap-1"><h2 className="card-title row gap-2"><Users size={18} aria-hidden="true" />Family plan</h2><span className="t-sm t-muted">Stays on this phone only.</span></div></div>
          <div className="card-body stack gap-4">
            {[['meeting', 'Meeting place', 'e.g. Government school on the hill'], ['contact', 'Out-of-area contact', 'Name and number of a relative elsewhere'], ['route', 'Route to higher ground', 'e.g. Temple road, avoid the river path'], ['needs', 'Special needs', 'Medicines, mobility, infants, pets']].map(([id, label, ph]) => <Field key={id} label={label}>
              <input className="input" value={plan[id] ?? ''} placeholder={ph} onChange={(e) => setSaved((s) => ({ ...s, plan: { ...plan, [id]: e.target.value } }))} />
            </Field>)}
          </div>
        </Card>
        <Card pad><div className="stack gap-3"><h2 className="card-title">Official sources</h2>
          {OFFICIAL_LINKS.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="row between t-sm" style={{ textDecoration: 'none' }}>{l.label}<ExternalLink size={15} aria-hidden="true" /></a>)}
        </div></Card>
      </div>
    </div>
  </div>;
}
