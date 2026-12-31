'use client';

import { useState } from 'react';
import { LocateFixed, MapPin, TriangleAlert, Wifi } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { ConfirmDialog, CreateDialog, Dialog, Form } from '../../../../src/components/dialog';
import { currentPosition } from '../../../../src/components/position';
import { toast } from '../../../../src/components/toast';
import { Badge, Button, EmptyState, Field, FormError, Loaded, PageHeader } from '../../../../src/components/ui';
import { useAction, useApi } from '../../../../src/components/use-api';

const DISTANCES = [[100, '100 metres'], [200, '200 metres'], [300, '300 metres'], [500, '500 metres'], [1000, '1 kilometre']];
// Everyone at the branch is measured from this point, so it has to be better than the location of one check-in.
const PIN_ACCURACY_METRES = 100;

async function findLocation() {
  const { latitude, longitude, accuracy } = await currentPosition();
  if (accuracy > PIN_ACCURACY_METRES) throw new Error(`This device only knows where it is to within ${Math.round(accuracy).toLocaleString('en-GB')} metres. Use your phone, or copy the location from Google Maps.`);
  return [`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`, `Location found, right to within about ${Math.ceil(accuracy)} metres.`];
}

// A browser cannot see the Wi-Fi itself, only the internet connection it leads to, and the server is what sees that.
async function scanNetwork() {
  // Only some phones report this. Thousands of people share a mobile network's address, so it must not become a branch.
  if (navigator.connection?.type === 'cellular') throw new Error('This phone is using mobile data. Connect it to the branch Wi-Fi, then scan again.');
  const { ipAddress } = await apiRequest('/api/office-networks/current');
  if (!ipAddress) throw new Error('The app cannot see internet connections until TRUSTED_PROXY_MODE is set to true in the hosting settings.');
  return [ipAddress, 'Network found. Keep it only if this device is on the branch internet now, not on mobile data or a VPN.'];
}

// A field the device can fill in: find() gives the value and a sentence about it.
function FoundField({ action, icon, find, initial = '', ...field }) {
  const [value, setValue] = useState(initial); const [note, setNote] = useState('');
  const [run, busy, error] = useAction(async () => { setNote(''); const [found, sentence] = await find(); setValue(found); setNote(sentence); });
  return <div>
    <Field {...field} value={value} onChange={(event) => { setValue(event.target.value); setNote(''); }} autoComplete="off" spellCheck={false} />
    <Button className="mt-3" variant="secondary" size="sm" icon={icon} busy={busy} onClick={run}>{action}</Button>
    <p className="mt-2 text-sm text-soft empty:hidden" role="status">{note}</p>
    {error && <div className="mt-2"><FormError error={error} /></div>}
  </div>;
}

function BranchForm({ branch, submitLabel, onSubmit, onCancel }) {
  return <Form submitLabel={submitLabel} onCancel={onCancel} onSubmit={onSubmit}>
    <Field label="Name" name="name" defaultValue={branch?.name} placeholder="Main building" minLength={2} maxLength={120} required autoFocus />
    <FoundField label="Location" name="location" initial={branch?.radiusMetres ? `${branch.latitude}, ${branch.longitude}` : ''} action="Use my location" icon={LocateFixed} find={findLocation} placeholder="5.603717, -0.186964" pattern="\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*" title="Two numbers with a comma between them, such as 5.603717, -0.186964" hint="Press the button if you are at the branch now. For another branch, right-click it in Google Maps and copy the two numbers." />
    <Field label="Allowed distance" name="radiusMetres" as="select" options={DISTANCES} defaultValue={branch?.radiusMetres || 200} hint="How far from that point staff can be. Choose the smallest distance that covers the whole site." required />
    <FoundField label="Network" name="ipAddress" initial={branch?.ipAddress || ''} action="Scan this network" icon={Wifi} find={scanNetwork} hint="With this set, staff must also be on the branch internet. If the address changes, nobody can check in there until you scan again." />
  </Form>;
}

function Proof({ branch: { latitude, longitude, radiusMetres, ipAddress } }) {
  return <p className="text-sm text-soft">
    {radiusMetres && <>Within {radiusMetres.toLocaleString('en-GB')} metres of <a className="link" href={`https://www.google.com/maps?q=${latitude},${longitude}`} target="_blank" rel="noreferrer">this point on the map<span className="sr-only"> (opens in a new tab)</span></a></>}
    {radiusMetres && ipAddress && ', and '}
    {ipAddress && <>{radiusMetres ? 'on' : 'On'} network <span className="tabular-nums wrap-anywhere">{ipAddress}</span></>}
  </p>;
}

export default function BranchesPage() {
  const branches = useApi('/api/office-networks'); const [confirming, setConfirming] = useState(null); const [editing, setEditing] = useState(null);
  async function save(path, method, { name, ipAddress, location, radiusMetres }, close, note) {
    const [latitude, longitude] = location?.split(',').map(Number) || [];
    await apiRequest(path, method, { name, ipAddress, location: location && { latitude, longitude, radiusMetres: Number(radiusMetres) } });
    await branches.reload(); close(); toast(`${name} was ${note}`);
  }
  const toggle = (branch) => ({
    title: branch.active ? `Switch off ${branch.name}?` : `Switch on ${branch.name}?`, body: branch.active ? 'Staff will not be able to check in or out there.' : 'Staff will be able to check in and out there.', action: branch.active ? 'Switch off' : 'Switch on', danger: branch.active,
    run: async () => { const saved = await apiRequest(`/api/office-networks/${branch.id}`, 'PATCH', { active: !branch.active }); branches.update((items) => items.map((item) => item.id === saved.id ? saved : item)); toast(`${branch.name} is ${saved.active ? 'on' : 'off'}`); }
  });
  return <>
    <PageHeader title="Branches" description="Staff can check in and out only at these places. Their location is checked when they press the button, and at no other time."><CreateDialog label="Add branch">{(close) => <BranchForm submitLabel="Add branch" onCancel={close} onSubmit={(values) => save('/api/office-networks', 'POST', values, close, 'added')} />}</CreateDialog></PageHeader>
    {branches.data?.length > 0 && !branches.data.some((branch) => branch.active) && <p className="mb-5 flex items-start gap-3 rounded-xl bg-warn-tint px-4 py-3 text-warn sm:px-5"><TriangleAlert className="mt-0.5 size-5 flex-none" aria-hidden="true" /><span><strong>Nobody can check in.</strong> Switch on at least one branch.</span></p>}
    <section className="panel" aria-label="Branches"><Loaded request={branches} empty={<EmptyState icon={MapPin} title="No branches yet">Until you add one, nobody can check in or out.</EmptyState>}>{(items) => <ul className="rows">{items.map((branch) => <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:px-5" key={branch.id}><div className="min-w-0 flex-1 basis-52"><p className="flex items-center gap-2 font-semibold">{branch.name}<Badge tone={branch.active ? 'ok' : undefined}>{branch.active ? 'On' : 'Off'}</Badge></p><Proof branch={branch} /></div><div className="flex gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(branch)} aria-label={`Edit ${branch.name}`}>Edit</Button><Button variant="secondary" size="sm" onClick={() => setConfirming(toggle(branch))} aria-label={`Switch ${branch.active ? 'off' : 'on'} ${branch.name}`}>Switch {branch.active ? 'off' : 'on'}</Button></div></li>)}</ul>}</Loaded></section>
    <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing?.name}`}>{editing && <BranchForm branch={editing} submitLabel="Save changes" onCancel={() => setEditing(null)} onSubmit={(values) => save(`/api/office-networks/${editing.id}`, 'PUT', values, () => setEditing(null), 'updated')} />}</Dialog>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </>;
}
