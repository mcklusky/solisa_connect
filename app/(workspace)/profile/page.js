'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import ChangePasswordForm from '../../../src/components/change-password-form';
import { date, sentence } from '../../../src/components/format';
import { roleLabel } from '../../../src/components/role-label';
import { setTheme, useTheme } from '../../../src/components/theme';
import { Avatar, Badge, ErrorState, ListSkeleton, PageHeader, Panel } from '../../../src/components/ui';
import { ACCOUNT, reload, useApiState } from '../../../src/components/use-api';

const THEMES = [['system', 'Match device', Monitor], ['light', 'Light', Sun], ['dark', 'Dark', Moon]];

function Appearance() {
  const theme = useTheme();
  return <fieldset className="grid grid-cols-3 gap-2 p-4 sm:p-5"><legend className="sr-only">Appearance</legend>{THEMES.map(([value, label, Icon]) => <label className="grid cursor-pointer justify-items-center gap-1.5 rounded-lg border border-line-strong px-2 py-3 text-center text-sm font-semibold has-checked:border-primary has-checked:bg-tint has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary" key={value}><input className="sr-only" type="radio" name="theme" value={value} checked={theme === value} onChange={() => setTheme(value)} /><Icon className="size-5" aria-hidden="true" />{label}</label>)}</fieldset>;
}

export default function ProfilePage() {
  const { data: account, error } = useApiState(ACCOUNT);
  if (!account) return <><PageHeader title="Profile and settings" /><div className="panel">{error ? <ErrorState error={error} onRetry={() => reload(ACCOUNT)} /> : <ListSkeleton />}</div></>;
  if (account.mustChangePassword) return <><PageHeader title="Choose your own password" description="You signed in with a temporary password. Replace it to open the rest of Solis Connect." /><section className="panel max-w-xl p-5 sm:p-6"><ChangePasswordForm required /></section></>;
  const details = [['Email', account.email], ['Employee ID', account.employeeNumber], ['Department', account.department || 'Not set'], ['Job title', account.jobTitle], ['Joined', account.joinedAt ? date(account.joinedAt) : 'Not recorded'], ['Employment', sentence(account.employmentStatus)]];
  return <>
    <PageHeader title="Profile and settings" />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel>
        <div className="flex items-center gap-4 border-b border-line p-4 sm:p-5"><Avatar name={account.name} className="size-14 text-lg" /><div className="min-w-0"><h2 className="text-xl">{account.name}</h2><p className="mt-1 flex flex-wrap gap-1.5">{account.roles.length ? account.roles.map((role) => <Badge tone="info" key={role}>{roleLabel(role)}</Badge>) : <Badge>No role</Badge>}</p></div></div>
        <dl className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 sm:p-5">{details.map(([label, value]) => <div key={label}><dt className="text-sm text-faint">{label}</dt><dd className="font-semibold wrap-anywhere">{value}</dd></div>)}</dl>
        <p className="border-t border-line px-4 py-3 text-sm text-soft sm:px-5">Something wrong? Human Resources can correct these details.</p>
      </Panel>
      <div className="grid gap-5">
        <Panel title="Appearance"><Appearance /></Panel>
        <Panel title="Password"><div className="p-4 sm:p-5"><ChangePasswordForm /></div></Panel>
      </div>
    </div>
  </>;
}
