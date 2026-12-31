'use client';

import { useDeferredValue, useState } from 'react';
import { Copy, KeyRound, MoreHorizontal, Pencil, UserCheck, Users, UserX } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { DataTable } from '../../../../src/components/data-table';
import { ConfirmDialog, CreateDialog, Dialog, Form } from '../../../../src/components/dialog';
import { MenuItem, Popover } from '../../../../src/components/menu';
import { roleLabel } from '../../../../src/components/role-label';
import { toast } from '../../../../src/components/toast';
import { Avatar, Badge, Button, EmptyState, Field, Loaded, PageHeader, Tabs } from '../../../../src/components/ui';
import { useAccount, useApi } from '../../../../src/components/use-api';

const VIEWS = { active: (person) => person.active, inactive: (person) => !person.active, all: () => true };

function EmployeeForm({ employee, departments, roles, submitLabel, onSubmit, onClose }) {
  const current = employee?.roles || ['EMPLOYEE'];
  async function submit(_, form) {
    const values = { ...Object.fromEntries(['name', 'email', 'employeeNumber', 'jobTitle'].map((key) => [key, form.get(key)])), departmentId: form.get('departmentId') || null, joinedAt: form.get('joinedAt') || null };
    const selected = form.getAll('roles');
    // Leave roles out when untouched: sending them needs a stronger permission.
    if (roles && (selected.length !== current.length || selected.some((role) => !current.includes(role)))) { if (!selected.length) throw new Error('Choose at least one role.'); values.roles = selected; }
    await onSubmit(values);
  }
  return <Form submitLabel={submitLabel} onSubmit={submit} onCancel={onClose}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="name" defaultValue={employee?.name} minLength={2} maxLength={120} required autoFocus />
      <Field label="Work email" name="email" type="email" defaultValue={employee?.email} required />
      <Field label="Employee ID" name="employeeNumber" defaultValue={employee?.employeeNumber} maxLength={40} required />
      <Field label="Job title" name="jobTitle" defaultValue={employee?.jobTitle} minLength={2} maxLength={120} required />
      <Field label="Department" as="select" name="departmentId" options={[['', 'No department'], ...departments.map((department) => [department.id, department.name])]} defaultValue={employee?.departmentId || ''} />
      <Field label="Start date" name="joinedAt" type="date" defaultValue={employee?.joinedAt?.slice(0, 10)} />
    </div>
    {roles && <fieldset><legend className="label">Roles</legend><div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">{roles.map((role) => <label className="flex min-h-9 items-center gap-2.5 max-md:min-h-11" key={role.id}><input className="check" type="checkbox" name="roles" value={role.name} defaultChecked={current.includes(role.name)} />{roleLabel(role.name)}</label>)}</div></fieldset>}
  </Form>;
}

function IssuedPassword({ issued }) {
  const copy = () => navigator.clipboard.writeText(issued.password).then(() => toast('Password copied'), () => toast('Copying is blocked here. Select the password instead', true));
  return <div className="grid gap-4"><p className="flex items-center justify-between gap-3 rounded-lg bg-sunken p-3 pl-4"><code className="text-lg font-bold wrap-anywhere select-all">{issued.password}</code><Button variant="secondary" size="sm" icon={Copy} onClick={copy}>Copy</Button></p><p className="text-soft">This is shown only once. Give it to them privately. They must choose their own password when they first sign in.</p></div>;
}

export default function EmployeesPage() {
  const account = useAccount(); const employees = useApi('/api/employees'); const { data: departments = [] } = useApi('/api/departments');
  // Only role administrators may read roles; everyone else gets the form without them.
  const { data: roleData } = useApi(account?.permissions.includes('roles.manage') ? '/api/roles' : null); const roles = roleData?.roles;
  const [query, setQuery] = useState(''); const [view, setView] = useState('active');
  const [editing, setEditing] = useState(null); const [confirming, setConfirming] = useState(null); const [issued, setIssued] = useState(null);
  const text = useDeferredValue(query).trim().toLowerCase();

  async function create(values, close) { const { temporaryPassword } = await apiRequest('/api/employees', 'POST', values); await employees.reload(); close(); setIssued({ name: values.name, password: temporaryPassword }); }
  async function update(employee, values, note) { await apiRequest(`/api/employees/${employee.id}`, 'PATCH', values); await employees.reload(); setEditing(null); toast(note); }
  const reset = (employee) => ({ title: `Reset the password for ${employee.name}?`, body: 'Their current password stops working. You will get a temporary one to give them.', action: 'Reset password', run: async () => { const { temporaryPassword } = await apiRequest(`/api/employees/${employee.id}/reset-password`, 'POST'); setIssued({ name: employee.name, password: temporaryPassword }); } });
  const deactivate = (employee) => ({ title: `Deactivate ${employee.name}?`, body: 'They lose access immediately. Their records are kept and you can reactivate them later.', action: 'Deactivate', danger: true, run: () => update(employee, { active: false }, `${employee.name} was deactivated`) });
  const reactivate = (employee) => ({ title: `Reactivate ${employee.name}?`, body: 'They can sign in again with their existing password and roles.', action: 'Reactivate', run: () => update(employee, { active: true }, `${employee.name} was reactivated`) });

  const columns = [
    { label: 'Name', lead: true, render: (person) => <span className="flex items-center gap-3"><Avatar name={person.name} /><span className="min-w-0"><span className="flex flex-wrap items-center gap-2 font-semibold text-ink">{person.name}{!person.active && <Badge>Inactive</Badge>}</span><span className="block text-sm wrap-anywhere">{person.email}</span></span></span> },
    { label: 'Employee ID', minor: true, render: (person) => <span className="whitespace-nowrap tabular-nums">{person.employeeNumber}</span> },
    { label: 'Job title', render: (person) => person.jobTitle },
    { label: 'Department', render: (person) => person.department },
    { label: 'Roles', render: (person) => person.roles?.map(roleLabel).join(', ') },
    { label: 'Actions', actions: true, render: (person) => <Popover className="btn btn-icon" label={`Actions for ${person.name}`} trigger={<MoreHorizontal aria-hidden="true" />}><MenuItem icon={Pencil} onClick={() => setEditing(person)}>Edit details</MenuItem><MenuItem icon={KeyRound} onClick={() => setConfirming(reset(person))}>Reset password</MenuItem>{person.active ? <MenuItem icon={UserX} danger onClick={() => setConfirming(deactivate(person))}>Deactivate</MenuItem> : <MenuItem icon={UserCheck} onClick={() => setConfirming(reactivate(person))}>Reactivate</MenuItem>}</Popover> }
  ];
  const visible = employees.data?.filter((person) => VIEWS[view](person) && `${person.name} ${person.email} ${person.employeeNumber} ${person.jobTitle} ${person.department || ''} ${person.roles?.map(roleLabel).join(' ') || ''}`.toLowerCase().includes(text)) || [];
  const total = (key) => employees.data?.filter(VIEWS[key]).length;
  return <>
    <PageHeader title="Employees" description="Create accounts, assign roles, and remove access when someone leaves."><CreateDialog label="Add employee" width="42rem">{(close) => <EmployeeForm departments={departments} roles={roles} submitLabel="Create account" onSubmit={(values) => create(values, close)} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel overflow-hidden" aria-label="Employees">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3"><Tabs label="Show" value={view} onChange={setView} options={[['active', 'Active', total('active')], ['inactive', 'Inactive', total('inactive')], ['all', 'All', total('all')]]} /><Field className="w-full sm:w-72" label="Search employees" hideLabel type="search" placeholder="Search by name, ID, role" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      <Loaded request={employees} rows={6}>{() => visible.length ? <DataTable caption="Employees" columns={columns} rows={visible} /> : <EmptyState icon={Users} title="Nobody matches">Try a shorter name, or show all employees.</EmptyState>}</Loaded>
    </section>
    <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing?.name}`} width="42rem">{editing && <EmployeeForm employee={editing} departments={departments} roles={roles} submitLabel="Save changes" onSubmit={(values) => update(editing, values, `${values.name} was updated`)} onClose={() => setEditing(null)} />}</Dialog>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
    <Dialog open={Boolean(issued)} onClose={() => setIssued(null)} title={`Temporary password for ${issued?.name}`}>{issued && <IssuedPassword issued={issued} />}</Dialog>
  </>;
}
