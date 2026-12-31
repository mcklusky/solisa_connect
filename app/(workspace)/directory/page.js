'use client';

import { Suspense, useDeferredValue, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Users } from 'lucide-react';
import { MessageButton } from '../../../src/components/colleague';
import { DataTable } from '../../../src/components/data-table';
import { date, people, sentence } from '../../../src/components/format';
import { Avatar, Badge, EmptyState, Field, ListSkeleton, Loaded, PageHeader } from '../../../src/components/ui';
import { useApi } from '../../../src/components/use-api';

const COLUMNS = [
  { label: 'Name', lead: true, render: (person) => <span className="flex items-center gap-3"><Avatar name={person.name} /><span className="min-w-0"><span className="flex flex-wrap items-center gap-x-2 font-semibold text-ink">{person.name}{person.employmentStatus !== 'active' && <Badge>{sentence(person.employmentStatus)}</Badge>}</span><a className="link text-sm font-normal" href={`mailto:${person.email}`}>{person.email}</a></span></span> },
  { label: 'Job title', render: (person) => person.jobTitle },
  { label: 'Department', render: (person) => person.department },
  { label: 'Employee ID', minor: true, render: (person) => <span className="tabular-nums">{person.employeeNumber}</span> },
  { label: 'Joined', minor: true, render: (person) => person.joinedAt && date(person.joinedAt) },
  { label: 'Message', actions: true, render: (person) => <MessageButton person={person} /> }
];

function Directory() {
  const staff = useApi('/api/employees'); const params = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || ''); const [department, setDepartment] = useState(params.get('department') || '');
  const text = useDeferredValue(query).trim().toLowerCase();
  const departments = [...new Set(staff.data?.map((person) => person.department).filter(Boolean))].sort();
  const visible = staff.data?.filter((person) => (!department || person.department === department) && `${person.name} ${person.email} ${person.department || ''} ${person.employeeNumber} ${person.jobTitle}`.toLowerCase().includes(text)) || [];
  return <section className="panel overflow-hidden" aria-label="People">
    {!staff.error && <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1fr_15rem] sm:px-5"><Field label="Search people" hideLabel type="search" placeholder="Search by name, job, ID or email" value={query} onChange={(event) => setQuery(event.target.value)} /><Field label="Department" hideLabel as="select" options={[['', 'All departments'], ...departments]} value={department} onChange={(event) => setDepartment(event.target.value)} /></div>}
    <Loaded request={staff} rows={6}>{() => visible.length ? <><p className="sr-only" role="status">{people(visible.length)}</p><DataTable caption="Hospital staff" columns={COLUMNS} rows={visible} /></> : <EmptyState icon={Users} title="Nobody matches">Try a shorter name, or choose all departments.</EmptyState>}</Loaded>
  </section>;
}

export default function DirectoryPage() { return <><PageHeader title="Directory" description="Find a colleague and how to reach them." /><Suspense fallback={<div className="panel"><ListSkeleton rows={6} /></div>}><Directory /></Suspense></>; }
