'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../../../../src/components/api-request';
import { roleLabel } from '../../../../src/components/role-label';

const permissionLabel = (code) => { const [area, verb] = code.split('.'); return `${verb[0].toUpperCase()}${verb.slice(1)} ${area.replaceAll('_', ' ')}`; };

export default function RolesPage() {
  const [data, setData] = useState({ roles: [], permissions: [] });
  const [message, setMessage] = useState('Loading roles…');
  const [saved, setSaved] = useState({});
  useEffect(() => { apiRequest('/api/roles').then((result) => { setData(result); setMessage(''); }).catch((error) => setMessage(error.message)); }, []);
  async function save(event, role) {
    event.preventDefault();
    const permissions = new FormData(event.currentTarget).getAll('permissions');
    const note = await apiRequest(`/api/roles/${role.id}`, 'PUT', { permissions }).then(() => 'Saved. Applies immediately.', (error) => error.message);
    setSaved((current) => ({ ...current, [role.id]: note }));
  }
  return <main className="p-6 lg:p-10"><div className="mx-auto max-w-6xl">
    <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Administration</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Roles &amp; permissions</h1><p className="mt-2 text-slate-600">Choose what each role can do. Assign roles to people under Employees.</p>
    {message && <p className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">{message}</p>}
    <div className="mt-8 grid gap-4 md:grid-cols-2">{data.roles.map((role) => { const locked = role.name === 'SUPER_ADMINISTRATOR'; return <form className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm" key={role.id} onSubmit={(event) => save(event, role)}>
      <fieldset disabled={locked}><legend className="font-semibold text-slate-900">{roleLabel(role.name)}</legend><div className="mt-4 grid gap-2 sm:grid-cols-2">{data.permissions.map((code) => <label className="flex items-center gap-2 text-sm text-slate-700" key={code}><input type="checkbox" name="permissions" value={code} defaultChecked={role.permissions.includes(code)} />{permissionLabel(code)}</label>)}</div></fieldset>
      {locked ? <p className="mt-5 text-sm text-slate-500">Always has every permission.</p> : <div className="mt-5 flex items-center gap-4"><button className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white" type="submit" aria-label={`Save ${roleLabel(role.name)}`}>Save</button><p className="text-sm text-slate-600" role="status">{saved[role.id]}</p></div>}
    </form>; })}</div>
  </div></main>;
}
