'use client';

import { useEffect, useState } from 'react';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('Loading departments…');
  const load = () => fetch('/api/departments').then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error?.message || 'Unable to load departments'); setDepartments(body.data); setMessage(''); }).catch((error) => setMessage(error.message));
  useEffect(() => { load(); }, []);
  async function submit(event) { event.preventDefault(); setMessage('Saving…'); const response = await fetch('/api/departments', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) }); const body = await response.json(); if (!response.ok) { setMessage(body.error?.message || 'Unable to save department'); return; } setName(''); setMessage('Department created.'); load(); }
  return <main className="p-6 lg:p-10"><div className="mx-auto max-w-4xl"><p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Administration</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Departments</h1><form className="mt-8 flex gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={submit}><input className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} placeholder="Department name" required /><button className="rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white" type="submit">Add department</button></form>{message && <p className="mt-3 text-sm text-slate-600">{message}</p>}<div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-sm">{departments.map((department) => <div className="p-5" key={department.id}><p className="font-semibold text-slate-900">{department.name}</p>{department.description && <p className="mt-1 text-sm text-slate-600">{department.description}</p>}</div>)}{!message && departments.length === 0 && <p className="p-6 text-slate-600">No departments yet.</p>}</div></div></main>;
}
