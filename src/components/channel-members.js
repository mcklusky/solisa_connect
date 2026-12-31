'use client';

import { useState } from 'react';
import { LogOut, UserMinus, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiRequest } from './api-request';
import { ConfirmDialog, Dialog } from './dialog';
import { people } from './format';
import { toast } from './toast';
import { Avatar, Badge, Button, Field, FormError, IconButton, Loaded } from './ui';
import { reload, useAccount, useAction, useApi } from './use-api';

export default function ChannelMembers({ channel, membership, open, onClose }) {
  const [adding, setAdding] = useState(false);
  return <Dialog drawer open={open} onClose={() => { setAdding(false); onClose(); }} title={adding ? `Add people to ${channel.name}` : `People in ${channel.name}`}>{adding ? <AddPeople channel={channel} onDone={() => setAdding(false)} /> : <Members channel={channel} membership={membership} onAdd={() => setAdding(true)} />}</Dialog>;
}

function Members({ channel, membership, onAdd }) {
  const path = `/api/channels/${channel.id}/members`;
  const account = useAccount(); const router = useRouter(); const members = useApi(path); const [confirming, setConfirming] = useState(null);
  const admin = membership.role === 'admin'; const canAdd = admin && account?.permissions.includes('employees.read');
  const removal = (person) => ({ title: `Remove ${person.name}?`, body: `They will no longer see ${channel.name} or its messages.`, action: 'Remove', danger: true, run: async () => { await apiRequest(`${path}/${person.userId}`, 'DELETE'); await members.reload(); reload('/api/channels'); toast(`${person.name} was removed`); } });
  const leaving = { title: `Leave ${channel.name}?`, body: 'You will stop seeing its messages. A channel administrator can add you again.', action: 'Leave channel', danger: true, run: async () => { await apiRequest(`${path}/${account.id}`, 'DELETE'); await reload('/api/channels'); router.replace('/messages'); toast(`You left ${channel.name}`); } };
  return <div className="grid gap-4">
    {channel.description && <p className="text-soft">{channel.description}</p>}
    {canAdd && <Button icon={UserPlus} onClick={onAdd}>Add people</Button>}
    <Loaded request={members}>{(list) => <ul className="rows">{list.map((person) => <li className="flex items-center gap-3 py-2.5" key={person.userId}><Avatar name={person.name} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{person.name}{person.userId === account?.id && ' (you)'}</span><span className="block truncate text-sm text-soft">{person.jobTitle}</span></span>{person.role === 'admin' && <Badge>Channel admin</Badge>}{admin && person.userId !== account?.id && <IconButton label={`Remove ${person.name}`} icon={UserMinus} onClick={() => setConfirming(removal(person))} />}</li>)}</ul>}</Loaded>
    <Button variant="secondary" icon={LogOut} onClick={() => setConfirming(leaving)}>Leave channel</Button>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </div>;
}

function AddPeople({ channel, onDone }) {
  const path = `/api/channels/${channel.id}/members`;
  const employees = useApi('/api/employees'); const members = useApi(path);
  const [query, setQuery] = useState(''); const [chosen, setChosen] = useState([]);
  const [add, busy, error] = useAction(async () => { const { added } = await apiRequest(path, 'POST', { employeeIds: chosen }); await members.reload(); reload('/api/channels'); toast(`${people(added)} added`); onDone(); });
  const present = new Set(members.data?.map((person) => person.employeeId));
  const matches = (employees.data || []).filter((person) => person.active && !present.has(person.id) && `${person.name} ${person.jobTitle} ${person.department || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="grid gap-4">
    <p className="text-sm text-soft">People you add can also read the earlier messages in this channel.</p>
    <Field label="Find a colleague" type="search" required value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, job or department" />
    <Loaded request={employees}>{() => matches.length ? <ul className="rows max-h-[50dvh] overflow-y-auto rounded-lg border border-line">{matches.map((person) => <li key={person.id}><label className="flex items-center gap-3 px-3 py-2.5 hover:bg-sunken"><input className="check" type="checkbox" checked={chosen.includes(person.id)} onChange={(event) => setChosen(event.target.checked ? [...chosen, person.id] : chosen.filter((id) => id !== person.id))} /><span className="min-w-0"><span className="block truncate font-semibold">{person.name}</span><span className="block truncate text-sm text-soft">{[person.jobTitle, person.department].filter(Boolean).join(', ')}</span></span></label></li>)}</ul> : <p className="py-4 text-center text-sm text-soft">{query ? `Nobody matches “${query}”.` : 'Everyone is already in this channel.'}</p>}</Loaded>
    <FormError error={error} />
    <div className="flex justify-end gap-2 max-sm:flex-col-reverse"><Button variant="secondary" onClick={onDone}>Cancel</Button><Button busy={busy} disabled={!chosen.length} onClick={add}>{chosen.length ? `Add ${people(chosen.length)}` : 'Add people'}</Button></div>
  </div>;
}
