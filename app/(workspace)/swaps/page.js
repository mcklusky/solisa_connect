'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { ConfirmDialog, CreateDialog, Form } from '../../../src/components/dialog';
import { date, dayKey, shortDate, time } from '../../../src/components/format';
import { toast } from '../../../src/components/toast';
import { Badge, Button, EmptyState, Field, ListSkeleton, Loaded, PageHeader } from '../../../src/components/ui';
import { useAccount, useApi, useNow } from '../../../src/components/use-api';

const SWAPS = '/api/shift-swaps';
const BADGES = { pending: ['warn', 'Waiting'], accepted: ['ok', 'Agreed'], declined: ['bad', 'Declined'], withdrawn: [undefined, 'Withdrawn'], expired: [undefined, 'Not answered'] };
const shift = (start) => `${shortDate(start)}, ${time(start)}`;
// The server refuses an answer once either shift has started.
const stateOf = (swap, now) => swap.status === 'pending' && [swap.myShiftAt, swap.theirShiftAt].some((start) => new Date(start) <= now) ? 'expired' : swap.status;

function ShiftFields({ legend, name, today }) {
  return <fieldset><legend className="label">{legend}</legend><div className="grid grid-cols-2 gap-4"><Field label="Date" type="date" name={`${name}Date`} min={today} required /><Field label="Starts at" type="time" name={`${name}Time`} required /></div></fieldset>;
}

function SwapForm({ account, onSubmit, onClose }) {
  const employees = useApi('/api/employees'); const today = dayKey(new Date());
  // Accra is UTC all year, so the time typed is the time stored.
  const at = (values, name) => `${values[`${name}Date`]}T${values[`${name}Time`]}:00.000Z`;
  return <Loaded request={employees}>{(people) => <Form submitLabel="Send request" onCancel={onClose} onSubmit={async (values) => { await onSubmit({ colleagueId: values.colleagueId, note: values.note, myShiftAt: at(values, 'my'), theirShiftAt: at(values, 'their') }); onClose(); }}>
    <Field label="Swap with" as="select" name="colleagueId" defaultValue="" required autoFocus options={[['', 'Choose a colleague'], ...people.filter((person) => person.active && person.employeeNumber !== account.employeeNumber).map((person) => [person.id, [person.name, person.jobTitle, person.department].filter(Boolean).join(', ')])]} />
    <ShiftFields legend="Your shift, which they will work" name="my" today={today} />
    <ShiftFields legend="Their shift, which you will work" name="their" today={today} />
    <Field label="Note" as="textarea" name="note" maxLength={500} />
  </Form>}</Loaded>;
}

function Swap({ swap, now, onAct }) {
  const state = stateOf(swap, now); const [tone, label] = BADGES[state];
  const act = (action, variant, text) => <Button size="sm" variant={variant} onClick={() => onAct(swap, action)} aria-label={`${text}, ${swap.name}`}>{text}</Button>;
  return <li className="grid gap-3 px-4 py-4 sm:px-5">
    <div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="font-semibold">{swap.name}</p><p className="text-sm text-soft">{swap.jobTitle}</p></div><Badge tone={tone}>{label}</Badge></div>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm"><dt className="text-soft">You give</dt><dd className="font-semibold tabular-nums">{shift(swap.myShiftAt)}</dd><dt className="text-soft">You take</dt><dd className="font-semibold tabular-nums">{shift(swap.theirShiftAt)}</dd></dl>
    {swap.note && <p className="text-sm whitespace-pre-wrap text-soft wrap-anywhere">{swap.note}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-[0.8125rem] text-faint">{swap.sent ? 'You asked' : 'They asked'} on {date(swap.createdAt)}</p>{state === 'pending' && <div className="flex gap-2">{swap.sent ? act('withdrawn', 'secondary', 'Withdraw') : <>{act('declined', 'secondary', 'Decline')}{act('accepted', 'primary', 'Accept')}</>}</div>}</div>
  </li>;
}

export default function SwapsPage() {
  const swaps = useApi(SWAPS); const account = useAccount(); const now = useNow(); const [confirming, setConfirming] = useState(null);
  async function create(values) { await apiRequest(SWAPS, 'POST', values); await swaps.reload(); toast('Swap request sent'); }
  function confirm(swap, status) {
    const [title, body, action, note] = {
      accepted: [`Swap with ${swap.name}?`, `You will work ${shift(swap.theirShiftAt)} and they will work ${shift(swap.myShiftAt)}. Then tell your supervisor, because this app does not change the rota.`, 'Accept swap', 'Swap agreed'],
      declined: ['Decline this swap?', `You keep your shift on ${shift(swap.myShiftAt)}. ${swap.name} will be told.`, 'Decline', 'Swap declined'],
      withdrawn: ['Withdraw this request?', `You keep your shift on ${shift(swap.myShiftAt)}. ${swap.name} will be told.`, 'Withdraw', 'Request withdrawn']
    }[status];
    // Loaded again even after a refusal, because then the other person has usually just answered.
    setConfirming({ title, body, action, danger: status !== 'accepted', run: async () => { try { await apiRequest(`${SWAPS}/${swap.id}`, 'PATCH', { status }); } finally { await swaps.reload(); } toast(note); } });
  }
  return <>
    <PageHeader title="Shift swaps" description="Ask a colleague to swap shifts, and answer when they ask you. Tell your supervisor about every agreed swap, because this app does not change the rota.">{account?.permissions.includes('employees.read') && <CreateDialog label="Ask for a swap">{(close) => <SwapForm account={account} onSubmit={create} onClose={close} />}</CreateDialog>}</PageHeader>
    <section className="panel" aria-label="Shift swaps">{now ? <Loaded request={swaps} empty={<EmptyState icon={ArrowLeftRight} title="No shift swaps yet">Swaps you ask for, and swaps colleagues ask you for, appear here.</EmptyState>}>{(items) => {
      const waiting = items.filter((swap) => !swap.sent && stateOf(swap, now) === 'pending');
      return [['Needs your answer', waiting], ['Your swaps', items.filter((swap) => !waiting.includes(swap))]].filter(([, group]) => group.length).map(([title, group]) => <section key={title}><h2 className="border-b border-line bg-sunken px-4 py-2 text-[0.8125rem] text-soft not-first:border-t sm:px-5">{title}</h2><ul className="rows">{group.map((swap) => <Swap swap={swap} now={now} onAct={confirm} key={swap.id} />)}</ul></section>);
    }}</Loaded> : <ListSkeleton />}</section>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </>;
}
