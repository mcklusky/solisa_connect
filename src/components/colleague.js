'use client';

import { useRouter } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { apiRequest } from './api-request';
import { toast } from './toast';
import { Button, Field, Loaded } from './ui';
import { reload, useAccount, useAction, useApi } from './use-api';

const isMe = (person, account) => person.employeeNumber === account?.employeeNumber;

// Chooses one other active employee, as "colleagueId".
export function ColleagueField({ label }) {
  const employees = useApi('/api/employees'); const account = useAccount();
  return <Loaded request={employees} rows={1}>{(people) => <Field label={label} as="select" name="colleagueId" defaultValue="" required autoFocus options={[['', 'Choose a colleague'], ...people.filter((person) => person.active && !isMe(person, account)).map((person) => [person.id, [person.name, person.jobTitle, person.department].filter(Boolean).join(', ')])]} />}</Loaded>;
}

export async function openDirect(employeeId, router) {
  const { id } = await apiRequest('/api/channels/direct', 'POST', { employeeId });
  await reload('/api/channels');
  router.push(`/messages?channel=${id}`);
}

export function MessageButton({ person }) {
  const router = useRouter(); const account = useAccount();
  const [open, busy] = useAction(() => openDirect(person.id, router).catch((error) => toast(error.message, true)));
  if (!account || !person.active || isMe(person, account)) return <span className="text-sm text-faint">{isMe(person, account) && 'You'}</span>;
  return <Button variant="secondary" size="sm" icon={MessageSquare} busy={busy} onClick={open} aria-label={`Message ${person.name}`}>Message</Button>;
}
