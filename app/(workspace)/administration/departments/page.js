'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { CreateDialog, Form } from '../../../../src/components/dialog';
import { people } from '../../../../src/components/format';
import { toast } from '../../../../src/components/toast';
import { EmptyState, Field, Loaded, PageHeader } from '../../../../src/components/ui';
import { useApi } from '../../../../src/components/use-api';

export default function DepartmentsPage() {
  const departments = useApi('/api/departments');
  async function create(values, close) { await apiRequest('/api/departments', 'POST', values); await departments.reload(); close(); toast(`${values.name} was added`); }
  return <>
    <PageHeader title="Departments" description="The teams people belong to. Choose a person’s department under Employees."><CreateDialog label="Add department">{(close) => <Form submitLabel="Add department" onCancel={close} onSubmit={(values) => create(values, close)}><Field label="Name" name="name" minLength={2} maxLength={120} required autoFocus /><Field label="What it does" as="textarea" name="description" maxLength={500} /></Form>}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Departments"><Loaded request={departments} empty={<EmptyState icon={Building2} title="No departments yet">Add the first one, then place people in it under Employees.</EmptyState>}>{(items) => <ul className="rows">{items.map((department) => <li className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5" key={department.id}><div className="min-w-0"><p className="font-semibold">{department.name}</p>{department.description && <p className="text-sm text-soft">{department.description}</p>}</div><span className="flex-none text-sm">{department.employees ? <Link className="link" href={`/directory?department=${encodeURIComponent(department.name)}`}>{people(department.employees)}</Link> : <span className="text-faint">Nobody yet</span>}</span></li>)}</ul>}</Loaded></section>
  </>;
}
