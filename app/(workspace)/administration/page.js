'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../../src/components/api-request';

const sections = [
  ['Departments', 'Create and manage organizational departments.', '/administration/departments', 'departments.manage'],
  ['Employees', 'Create accounts, assign roles, and manage access.', '/administration/employees', 'employees.manage'],
  ['Roles & permissions', 'Choose what each role can do.', '/administration/roles', 'roles.manage'],
  ['Announcements', 'Publish company and department notices.', '/administration/announcements', 'announcements.manage'],
  ['Report templates', 'Configure department reporting forms.', '/administration/reports', 'reports.manage'],
  ['Office networks', 'Manage authorized attendance networks.', '/administration/networks', 'office_networks.manage'],
  ['Audit log', 'Review security-sensitive actions.', '/administration/audit', 'roles.manage']
];

export default function AdministrationPage() {
  const [permissions, setPermissions] = useState(null); const [overview, setOverview] = useState(null); const [error, setError] = useState('');
  useEffect(() => { apiRequest('/api/employees/me').then(async (profile) => { setPermissions(profile.permissions); if (profile.permissions.includes('roles.manage')) setOverview(await apiRequest('/api/administration/overview')); }).catch((reason) => setError(reason.message)); }, []);
  const available = sections.filter(([, , , permission]) => permissions?.includes(permission));
  return <main className="p-6 lg:p-10"><div className="mx-auto max-w-7xl"><p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Administration</p><h1 className="mt-2 text-3xl font-bold text-slate-900">System management</h1><p className="mt-2 text-slate-600">Manage the workplace configuration available to authorized administrators.</p>{error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}{overview && <div className="mt-8 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Employees</p><p className="mt-2 text-3xl font-bold text-slate-900">{overview.employees}</p></div><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Departments</p><p className="mt-2 text-3xl font-bold text-slate-900">{overview.departments}</p></div></div>}{permissions && !available.length && <p className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">Your role has no administration access.</p>}<div className="mt-8 grid gap-4 md:grid-cols-2">{available.map(([title, description, href]) => <Link className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md" href={href} key={title}><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-2 text-sm text-slate-600">{description}</p><span className="mt-5 inline-block text-sm font-semibold text-blue-800">Manage →</span></Link>)}</div></div></main>;
}
