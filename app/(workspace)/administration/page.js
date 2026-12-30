'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const sections = [
  ['Departments', 'Create and manage organizational departments.', '/administration/departments'],
  ['Employees', 'Review employee records and employment status.', '/directory'],
  ['Roles & permissions', 'Configure access policies and department scope.', '#'],
  ,['Announcements', 'Publish company and department notices.', '/administration/announcements']
  ,['Report templates', 'Configure department reporting forms.', '/administration/reports']
  ,['Office networks', 'Manage authorized attendance networks.', '/administration/networks']
  ,['Audit log', 'Review security-sensitive actions.', '/administration/audit']
];

export default function AdministrationPage() {
  const [overview, setOverview] = useState(null); const [error, setError] = useState('');
  useEffect(() => { fetch('/api/administration/overview').then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error?.message || 'Unable to load overview'); setOverview(body.data); }).catch((reason) => setError(reason.message)); }, []);
  return <main className="p-6 lg:p-10"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Administration</p><h1 className="mt-2 text-3xl font-bold text-slate-900">System management</h1><p className="mt-2 text-slate-600">Manage the workplace configuration available to authorized administrators.</p>{error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}<div className="mt-8 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Employees</p><p className="mt-2 text-3xl font-bold text-slate-900">{overview?.employees ?? '—'}</p></div><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Departments</p><p className="mt-2 text-3xl font-bold text-slate-900">{overview?.departments ?? '—'}</p></div></div><div className="mt-8 grid gap-4 md:grid-cols-2">{sections.map(([title, description, href]) => <Link className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md" href={href} key={title}><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-2 text-sm text-slate-600">{description}</p><span className="mt-5 inline-block text-sm font-semibold text-blue-800">Manage →</span></Link>)}</div></div></main>;
}
