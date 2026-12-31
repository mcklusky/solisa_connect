'use client';

import { useState } from 'react';
import { TriangleAlert, Wifi } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { ConfirmDialog, CreateDialog, Form } from '../../../../src/components/dialog';
import { toast } from '../../../../src/components/toast';
import { Badge, Button, EmptyState, Field, Loaded, PageHeader } from '../../../../src/components/ui';
import { useApi } from '../../../../src/components/use-api';

export default function NetworksPage() {
  const networks = useApi('/api/office-networks'); const [confirming, setConfirming] = useState(null);
  async function create(values, close) { await apiRequest('/api/office-networks', 'POST', values); await networks.reload(); close(); toast(`${values.name} was added`); }
  const toggle = (network) => ({
    title: network.active ? `Switch off ${network.name}?` : `Switch on ${network.name}?`, body: network.active ? 'Staff on this network will not be able to check in or out.' : 'Staff on this network will be able to check in and out.', action: network.active ? 'Switch off' : 'Switch on', danger: network.active,
    run: async () => { const saved = await apiRequest(`/api/office-networks/${network.id}`, 'PATCH', { active: !network.active }); networks.update((items) => items.map((item) => item.id === saved.id ? saved : item)); toast(`${network.name} is ${saved.active ? 'on' : 'off'}`); }
  });
  return <>
    <PageHeader title="Office networks" description="Attendance is accepted only from these addresses. Use the public internet address of each building, which your internet provider can confirm."><CreateDialog label="Add network">{(close) => <Form submitLabel="Add network" onCancel={close} onSubmit={(values) => create(values, close)}><Field label="Name" name="name" placeholder="Main building" minLength={2} maxLength={120} required autoFocus /><Field label="Public IP address" name="ipAddress" placeholder="203.0.113.10" autoComplete="off" spellCheck={false} hint="One IPv4 or IPv6 address, not a range." required /></Form>}</CreateDialog></PageHeader>
    {networks.data?.length > 0 && !networks.data.some((network) => network.active) && <p className="mb-5 flex items-start gap-3 rounded-xl bg-warn-tint px-4 py-3 text-warn sm:px-5"><TriangleAlert className="mt-0.5 size-5 flex-none" aria-hidden="true" /><span><strong>Nobody can check in.</strong> Switch on at least one network.</span></p>}
    <section className="panel" aria-label="Office networks"><Loaded request={networks} empty={<EmptyState icon={Wifi} title="No networks yet">Until you add one, nobody can check in or out.</EmptyState>}>{(items) => <ul className="rows">{items.map((network) => <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:px-5" key={network.id}><div className="min-w-0 flex-1 basis-40"><p className="flex items-center gap-2 font-semibold">{network.name}<Badge tone={network.active ? 'ok' : undefined}>{network.active ? 'On' : 'Off'}</Badge></p><p className="text-sm text-soft tabular-nums wrap-anywhere">{network.ipAddress}</p></div><Button variant="secondary" size="sm" onClick={() => setConfirming(toggle(network))} aria-label={`Switch ${network.active ? 'off' : 'on'} ${network.name}`}>Switch {network.active ? 'off' : 'on'}</Button></li>)}</ul>}</Loaded></section>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </>;
}
