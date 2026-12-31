'use client';

import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { CreateDialog, Form } from '../../../src/components/dialog';
import { date, dateRange, sentence } from '../../../src/components/format';
import { toast } from '../../../src/components/toast';
import { Badge, EmptyState, Field, Loaded, PageHeader } from '../../../src/components/ui';
import { useApi } from '../../../src/components/use-api';

const TYPES = [['annual', 'Annual'], ['sick', 'Sick'], ['personal', 'Personal'], ['maternity', 'Maternity'], ['other', 'Other']];
const TONES = { pending: 'warn', approved: 'ok', rejected: 'bad' };

function LeaveForm({ onSubmit, onClose }) {
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');
  return <Form submitLabel="Send request" onCancel={onClose} onSubmit={async (values) => { await onSubmit(values); onClose(); }}>
    <Field label="Type of leave" as="select" name="leaveType" options={TYPES} required />
    <div className="grid gap-4 sm:grid-cols-2"><Field label="First day" type="date" name="startDate" required value={start} onChange={(event) => { setStart(event.target.value); if (end && end < event.target.value) setEnd(event.target.value); }} /><Field label="Last day" type="date" name="endDate" min={start} required value={end} onChange={(event) => setEnd(event.target.value)} /></div>
    {start && end >= start && <p className="text-sm font-semibold text-primary" role="status">{dateRange(start, end)}</p>}
    <Field label="Reason" as="textarea" name="reason" minLength={3} maxLength={2000} required />
  </Form>;
}

export default function LeavePage() {
  const requests = useApi('/api/leave');
  const submit = async (values) => { const record = await apiRequest('/api/leave', 'POST', values); requests.update((items) => [record, ...items]); toast('Leave request sent'); };
  return <>
    <PageHeader title="Leave" description="Your leave requests and where each one stands."><CreateDialog label="Request leave">{(close) => <LeaveForm onSubmit={submit} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Leave requests"><Loaded request={requests} empty={<EmptyState icon={CalendarDays} title="No leave requests">When you request time off, you can follow it here.</EmptyState>}>{(items) => <ul className="rows">{items.map((item) => <li className="flex items-start justify-between gap-4 px-4 py-4 sm:px-5" key={item.id}><div className="min-w-0"><p className="font-semibold">{sentence(item.leaveType)} leave</p><p className="text-sm">{dateRange(item.startDate, item.endDate)}</p><p className="mt-1 text-sm text-soft">{item.reason}</p><p className="mt-1 text-[0.8125rem] text-faint">Requested {date(item.createdAt)}</p></div><Badge tone={TONES[item.status]}>{sentence(item.status)}</Badge></li>)}</ul>}</Loaded></section>
  </>;
}
