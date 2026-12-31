'use client';

import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { Form } from '../../../../src/components/dialog';
import { PERMISSION_GROUPS } from '../../../../src/components/permissions';
import { roleLabel } from '../../../../src/components/role-label';
import { toast } from '../../../../src/components/toast';
import { Field, Loaded, PageHeader } from '../../../../src/components/ui';
import { useApi } from '../../../../src/components/use-api';

function RoleForm({ role, onSave }) {
  const locked = role.name === 'SUPER_ADMINISTRATOR';
  const groups = <fieldset className="grid gap-5" disabled={locked}><legend className="sr-only">{roleLabel(role.name)} can</legend>{PERMISSION_GROUPS.map(([title, permissions]) => <div key={title}><h3 className="mb-1 text-soft">{title}</h3>{Object.entries(permissions).map(([code, label]) => <label className="flex min-h-9 items-center gap-3 max-md:min-h-11" key={code}><input className="check" type="checkbox" name="permissions" value={code} defaultChecked={role.permissions.includes(code)} />{label}</label>)}</div>)}</fieldset>;
  if (locked) return <><p className="mb-5 flex items-center gap-2 rounded-lg bg-sunken px-3 py-2.5 text-sm"><LockKeyhole className="size-4 flex-none text-faint" aria-hidden="true" />Super administrators always have every permission, so nobody can lock the hospital out.</p>{groups}</>;
  return <Form className="grid gap-5" submitLabel={`Save ${roleLabel(role.name)}`} onSubmit={(_, form) => onSave(role, form.getAll('permissions'))}>{groups}</Form>;
}

export default function RolesPage() {
  const request = useApi('/api/roles'); const [chosen, setChosen] = useState(null);
  async function save(role, permissions) { await apiRequest(`/api/roles/${role.id}`, 'PUT', { permissions }); request.update((data) => ({ ...data, roles: data.roles.map((item) => item.id === role.id ? { ...item, permissions } : item) })); toast(`${roleLabel(role.name)} saved. It applies immediately`); }
  return <>
    <PageHeader title="Roles and permissions" description="Choose what each role can do. Give people their roles under Employees." />
    <section className="panel overflow-hidden" aria-label="Roles"><Loaded request={request} rows={6}>{({ roles }) => {
      const role = roles.find((item) => item.id === chosen) || roles[0];
      return <div className="grid md:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="border-b border-line p-4 md:hidden"><Field label="Role" as="select" required options={roles.map((item) => [item.id, roleLabel(item.name)])} value={role.id} onChange={(event) => setChosen(event.target.value)} /></div>
        <div className="border-r border-line p-2 max-md:hidden" role="group" aria-label="Role">{roles.map((item) => <button className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left ${item === role ? 'bg-tint font-bold text-primary' : 'hover:bg-sunken'}`} key={item.id} type="button" aria-pressed={item === role} onClick={() => setChosen(item.id)}>{roleLabel(item.name)}<span className="text-sm font-normal text-faint tabular-nums">{item.permissions.length}<span className="sr-only"> permissions</span></span></button>)}</div>
        <div className="p-4 sm:p-6"><h2 className="mb-4 max-md:hidden">{roleLabel(role.name)}</h2><RoleForm role={role} onSave={save} key={role.id} /></div>
      </div>;
    }}</Loaded></section>
  </>;
}
