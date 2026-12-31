'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, LifeBuoy } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { CreateDialog, Form } from '../../../src/components/dialog';
import { inSentence, sentence, when } from '../../../src/components/format';
import { toast } from '../../../src/components/toast';
import { Badge, EmptyState, Field, ListSkeleton, Loaded, PageHeader, Tabs } from '../../../src/components/ui';
import { useApi, useNow } from '../../../src/components/use-api';

const CATEGORIES = [['hardware', 'Device or hardware'], ['software', 'Software'], ['access', 'Sign-in or access'], ['network', 'Network or Wi-Fi'], ['other', 'Something else']];
const PRIORITIES = [['low', 'Low: can wait'], ['normal', 'Normal'], ['high', 'High: slowing my work'], ['urgent', 'Urgent: work has stopped']];
const TONES = { open: 'warn', in_progress: 'info', resolved: 'ok', closed: undefined };
const finished = (ticket) => ['resolved', 'closed'].includes(ticket.status);

function TicketForm({ onSubmit, onClose }) {
  const asset = useSearchParams().get('asset');
  return <Form submitLabel="Send to IT" onCancel={onClose} onSubmit={async (values) => { await onSubmit(values); onClose(); }}>
    <Field label="What is the problem" name="subject" minLength={3} maxLength={180} defaultValue={asset ? `Problem with ${asset}` : ''} required autoFocus />
    <div className="grid gap-4 sm:grid-cols-2"><Field label="About" as="select" name="category" options={CATEGORIES} required /><Field label="Priority" as="select" name="priority" options={PRIORITIES} defaultValue="normal" required /></div>
    <Field label="What happened" as="textarea" name="description" minLength={5} maxLength={5000} hint="Say where you are and what you were doing. Do not include patient details." required />
  </Form>;
}

function Helpdesk() {
  const tickets = useApi('/api/helpdesk/tickets'); const now = useNow(); const [view, setView] = useState('active');
  const submit = async (values) => { const ticket = await apiRequest('/api/helpdesk/tickets', 'POST', values); tickets.update((items) => [ticket, ...items]); toast('Sent to the IT helpdesk'); };
  const total = (done) => tickets.data?.filter((ticket) => finished(ticket) === done).length;
  return <>
    <PageHeader title="IT helpdesk" description="Report a problem and follow it until it is fixed."><CreateDialog label="Report a problem">{(close) => <TicketForm onSubmit={submit} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Your tickets">
      <div className="border-b border-line p-2"><Tabs label="Show" value={view} onChange={setView} options={[['active', 'Active', total(false)], ['finished', 'Resolved', total(true)]]} /></div>
      {now ? <Loaded request={tickets}>{(items) => { const visible = items.filter((ticket) => finished(ticket) === (view === 'finished')); return visible.length ? <div className="rows">{visible.map((ticket) => <details className="group" key={ticket.id}><summary className="flex list-none items-start justify-between gap-4 px-4 py-4 hover:bg-sunken sm:px-5 [&::-webkit-details-marker]:hidden"><span className="min-w-0"><span className="block font-semibold">{ticket.subject}</span><span className="block text-sm text-soft">{sentence(ticket.category)}, {ticket.priority} priority. Sent {inSentence(when(ticket.createdAt, now))}</span></span><span className="flex flex-none items-center gap-2"><Badge tone={TONES[ticket.status]}>{sentence(ticket.status)}</Badge><ChevronDown className="size-4 text-faint transition-transform group-open:rotate-180" aria-hidden="true" /></span></summary><p className="max-w-[70ch] px-4 pb-4 whitespace-pre-wrap sm:px-5">{ticket.description}</p></details>)}</div> : <EmptyState icon={LifeBuoy} title={view === 'active' ? 'No active tickets' : 'Nothing resolved yet'}>{view === 'active' ? 'Report a problem when a device, sign-in or system is not working.' : 'Fixed problems move here.'}</EmptyState>; }}</Loaded> : <ListSkeleton />}
    </section>
  </>;
}

export default function HelpdeskPage() { return <Suspense fallback={<div className="panel"><ListSkeleton /></div>}><Helpdesk /></Suspense>; }
