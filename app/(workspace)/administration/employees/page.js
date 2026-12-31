'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../../src/components/api-request';
import { roleLabel } from '../../../../src/components/role-label';

const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal';
const label = 'block text-sm font-semibold text-slate-700';
const action = 'text-sm font-semibold text-blue-800 disabled:opacity-60';

function EmployeeForm({ employee, departments, roles, busy, submitLabel, onSubmit, onCancel }) {
  const current = employee?.roles || ['EMPLOYEE'];
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = { ...Object.fromEntries(['name', 'email', 'employeeNumber', 'jobTitle'].map((key) => [key, form.get(key)])), departmentId: form.get('departmentId') || null, joinedAt: form.get('joinedAt') || null };
    const selected = form.getAll('roles');
    // Leave roles out when untouched: sending them needs a stronger permission.
    if (roles && (selected.length !== current.length || selected.some((role) => !current.includes(role)))) values.roles = selected;
    onSubmit(values);
  }
  return <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
    <label className={label}>Full name<input className={field} name="name" defaultValue={employee?.name} minLength={2} required /></label>
    <label className={label}>Work email<input className={field} name="email" type="email" defaultValue={employee?.email} required /></label>
    <label className={label}>Employee ID<input className={field} name="employeeNumber" defaultValue={employee?.employeeNumber} required /></label>
    <label className={label}>Job title<input className={field} name="jobTitle" defaultValue={employee?.jobTitle} minLength={2} required /></label>
    <label className={label}>Department<select className={field} name="departmentId" defaultValue={employee?.departmentId || ''}><option value="">No department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
    <label className={label}>Start date<input className={field} name="joinedAt" type="date" defaultValue={employee?.joinedAt?.slice(0, 10)} /></label>
    {roles && <fieldset className="sm:col-span-2"><legend className={label}>Roles</legend><div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">{roles.map((role) => <label className="flex items-center gap-2 text-sm text-slate-700" key={role.id}><input type="checkbox" name="roles" value={role.name} defaultChecked={current.includes(role.name)} />{roleLabel(role.name)}</label>)}</div></fieldset>}
    <div className="flex items-center gap-4 sm:col-span-2"><button className="rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">{submitLabel}</button>{onCancel && <button className={action} onClick={onCancel} type="button">Cancel</button>}</div>
  </form>;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState(null);
  const [message, setMessage] = useState('Loading employees…');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [created, setCreated] = useState(0);
  const [issued, setIssued] = useState(null);

  const load = () => apiRequest('/api/employees').then((data) => { setEmployees(data); setMessage(''); }).catch((error) => setMessage(error.message));
  useEffect(() => {
    load();
    apiRequest('/api/departments').then(setDepartments).catch(() => undefined);
    // Only role administrators may read roles; everyone else gets the form without them.
    apiRequest('/api/roles').then((data) => setRoles(data.roles)).catch(() => undefined);
  }, []);

  async function run(request, done) {
    setBusy(true); setMessage('');
    try { const data = await request(); await load(); done(data); } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  const create = (values) => run(() => apiRequest('/api/employees', 'POST', values), (data) => { setIssued({ name: values.name, password: data.temporaryPassword }); setCreated((count) => count + 1); });
  const update = (employee, values, note) => run(() => apiRequest(`/api/employees/${employee.id}`, 'PATCH', values), () => { setEditing(null); setMessage(note); });
  function resetPassword(employee) { if (window.confirm(`Reset the password for ${employee.name}? Their current password will stop working.`)) run(() => apiRequest(`/api/employees/${employee.id}/reset-password`, 'POST'), (data) => setIssued({ name: employee.name, password: data.temporaryPassword })); }
  function toggleActive(employee) { if (!employee.active || window.confirm(`Deactivate ${employee.name}? They will lose access immediately.`)) update(employee, { active: !employee.active }, `${employee.name} is now ${employee.active ? 'inactive' : 'active'}.`); }

  return <main className="p-6 lg:p-10"><div className="mx-auto max-w-6xl">
    <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Administration</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Employees</h1><p className="mt-2 text-slate-600">Create accounts, assign roles, and remove access when someone leaves.</p>
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="mb-4 font-semibold text-slate-900">Add an employee</h2><EmployeeForm key={created} departments={departments} roles={roles} busy={busy} submitLabel="Create account" onSubmit={create} /></section>
    <div aria-live="polite">
      {issued && <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><p className="font-semibold">Temporary password for {issued.name}</p><p className="mt-2"><code className="select-all rounded bg-white px-2 py-1 text-base">{issued.password}</code></p><p className="mt-3">Shown only once. Give it to them privately; they must choose their own password when they sign in.</p><button className="mt-3 font-semibold text-blue-800" onClick={() => setIssued(null)} type="button">Done</button></div>}
      {message && <p className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">{message}</p>}
    </div>
    <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-sm">{employees.map((employee) => <article className="p-5" key={employee.id}>{editing === employee.id ? <EmployeeForm employee={employee} departments={departments} roles={roles} busy={busy} submitLabel="Save changes" onSubmit={(values) => update(employee, values, `${values.name} was updated.`)} onCancel={() => setEditing(null)} /> : <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h3 className="font-semibold text-slate-900">{employee.name}{!employee.active && <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Inactive</span>}</h3><p className="mt-1 text-sm text-slate-600">{[employee.employeeNumber, employee.jobTitle, employee.department].filter(Boolean).join(' · ')}</p><p className="mt-1 text-sm text-slate-500">{employee.email}</p>{employee.roles && <p className="mt-1 text-xs font-semibold text-teal-700">{employee.roles.map(roleLabel).join(', ') || 'No role'}</p>}</div><div className="flex flex-wrap gap-4"><button className={action} aria-label={`Edit ${employee.name}`} disabled={busy} onClick={() => setEditing(employee.id)} type="button">Edit</button><button className={action} aria-label={`Reset password for ${employee.name}`} disabled={busy} onClick={() => resetPassword(employee)} type="button">Reset password</button><button className={action} aria-label={`${employee.active ? 'Deactivate' : 'Reactivate'} ${employee.name}`} disabled={busy} onClick={() => toggleActive(employee)} type="button">{employee.active ? 'Deactivate' : 'Reactivate'}</button></div></div>}</article>)}</div>
  </div></main>;
}
