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

const KINDS = {
  channel: { list: '/api/channels', home: '/messages', admin: 'Channel admin', adding: 'People you add can also read the earlier messages in this channel.', removed: 'or its messages.', left: 'You will stop seeing its messages. A channel administrator can add you again.' },
  project: { list: '/api/projects', home: '/projects', admin: 'Owner', adding: 'People you add can see, change and comment on every task in this project.', removed: 'and their tasks in it will have nobody assigned.', left: 'You will stop seeing its tasks, and yours will have nobody assigned. The project owner can add you again.' }
};

// The people in a channel or a project. "group" is that channel or project.
export default function Members({ kind, group, admin, open, onClose }) {
  const [adding, setAdding] = useState(false);
  return <Dialog drawer open={open} onClose={() => { setAdding(false); onClose(); }} title={adding ? `Add people to ${group.name}` : `People in ${group.name}`}>{adding ? <AddPeople kind={kind} group={group} onDone={() => setAdding(false)} /> : <People kind={kind} group={group} admin={admin} onAdd={() => setAdding(true)} />}</Dialog>;
}

function People({ kind, group, admin, onAdd }) {
  const words = KINDS[kind]; const path = `${words.list}/${group.id}/members`;
  const account = useAccount(); const router = useRouter(); const members = useApi(path); const [confirming, setConfirming] = useState(null);
  const canAdd = admin && account?.permissions.includes('employees.read');
  const removal = (person) => ({ title: `Remove ${person.name}?`, body: `They will no longer see ${group.name} ${words.removed}`, action: 'Remove', danger: true, run: async () => { await apiRequest(`${path}/${person.userId}`, 'DELETE'); await members.reload(); reload(words.list); toast(`${person.name} was removed`); } });
  const leaving = { title: `Leave ${group.name}?`, body: words.left, action: `Leave ${kind}`, danger: true, run: async () => { await apiRequest(`${path}/${account.id}`, 'DELETE'); await reload(words.list); router.replace(words.home); toast(`You left ${group.name}`); } };
  return <div className="grid gap-4">
    {group.description && <p className="text-soft">{group.description}</p>}
    {canAdd && <Button icon={UserPlus} onClick={onAdd}>Add people</Button>}
    <Loaded request={members}>{(list) => <ul className="rows">{list.map((person) => <li className="flex items-center gap-3 py-2.5" key={person.userId}><Avatar name={person.name} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{person.name}{person.userId === account?.id && ' (you)'}</span><span className="block truncate text-sm text-soft">{person.jobTitle}</span></span>{person.role === 'admin' && <Badge>{words.admin}</Badge>}{admin && person.userId !== account?.id && <IconButton label={`Remove ${person.name}`} icon={UserMinus} onClick={() => setConfirming(removal(person))} />}</li>)}</ul>}</Loaded>
    {!(admin && kind === 'project') && <Button variant="secondary" icon={LogOut} onClick={() => setConfirming(leaving)}>Leave {kind}</Button>}
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </div>;
}

function AddPeople({ kind, group, onDone }) {
  const words = KINDS[kind]; const path = `${words.list}/${group.id}/members`;
  const employees = useApi('/api/employees'); const members = useApi(path);
  const [query, setQuery] = useState(''); const [chosen, setChosen] = useState([]);
  const [add, busy, error] = useAction(async () => { const { added } = await apiRequest(path, 'POST', { employeeIds: chosen }); await members.reload(); reload(words.list); toast(`${people(added)} added`); onDone(); });
  const present = new Set(members.data?.map((person) => person.employeeId));
  const matches = (employees.data || []).filter((person) => person.active && !present.has(person.id) && `${person.name} ${person.jobTitle} ${person.department || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="grid gap-4">
    <p className="text-sm text-soft">{words.adding}</p>
    <Field label="Find a colleague" type="search" required value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, job or department" />
    <Loaded request={employees}>{() => matches.length ? <ul className="rows max-h-[50dvh] overflow-y-auto rounded-lg border border-line">{matches.map((person) => <li key={person.id}><label className="flex items-center gap-3 px-3 py-2.5 hover:bg-sunken"><input className="check" type="checkbox" checked={chosen.includes(person.id)} onChange={(event) => setChosen(event.target.checked ? [...chosen, person.id] : chosen.filter((id) => id !== person.id))} /><span className="min-w-0"><span className="block truncate font-semibold">{person.name}</span><span className="block truncate text-sm text-soft">{[person.jobTitle, person.department].filter(Boolean).join(', ')}</span></span></label></li>)}</ul> : <p className="py-4 text-center text-sm text-soft">{query ? `Nobody matches “${query}”.` : `Everyone is already in this ${kind}.`}</p>}</Loaded>
    <FormError error={error} />
    <div className="flex justify-end gap-2 max-sm:flex-col-reverse"><Button variant="secondary" onClick={onDone}>Cancel</Button><Button busy={busy} disabled={!chosen.length} onClick={add}>{chosen.length ? `Add ${people(chosen.length)}` : 'Add people'}</Button></div>
  </div>;
}
