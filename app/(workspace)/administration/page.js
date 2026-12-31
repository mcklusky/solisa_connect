'use client';

import Link from 'next/link';
import { ChevronRight, LockKeyhole, TriangleAlert } from 'lucide-react';
import { auditAction, auditDetail } from '../../../src/components/audit';
import { when } from '../../../src/components/format';
import { ADMINISTRATION, allowed } from '../../../src/components/navigation';
import { Badge, EmptyState, ErrorState, ListSkeleton, Loaded, PageHeader, Panel } from '../../../src/components/ui';
import { ACCOUNT, reload, useApi, useApiState, useNow } from '../../../src/components/use-api';

export default function AdministrationPage() {
  const { data: account, error } = useApiState(ACCOUNT); const now = useNow();
  const can = (permission) => account?.permissions.includes(permission);
  const overview = useApi(can('roles.manage') ? '/api/administration/overview' : null); const audit = useApi(can('roles.manage') ? '/api/audit-logs' : null); const networks = useApi(can('office_networks.manage') ? '/api/office-networks' : null);
  if (!account) return <><PageHeader title="Administration" /><div className="panel">{error ? <ErrorState error={error} onRetry={() => reload(ACCOUNT)} /> : <ListSkeleton />}</div></>;
  const sections = allowed(ADMINISTRATION, account);
  const notes = { '/administration/employees': overview.data?.employees, '/administration/departments': overview.data?.departments };
  const noNetwork = networks.data && !networks.data.some((network) => network.active);
  return <>
    <PageHeader title="Administration" description="The parts of Solis Connect your role can manage." />
    <div className={`grid items-start gap-5 ${can('roles.manage') ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : ''}`}>
      <section className="panel overflow-hidden" aria-label="What you can manage">{sections.length ? <ul className="rows">{sections.map((section) => <li key={section.href}><Link className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-sunken sm:px-5" href={section.href}><section.icon className="size-5 flex-none text-primary" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-semibold">{section.label}</span><span className="block text-sm text-soft">{section.about}</span></span>{section.href.endsWith('networks') && noNetwork && <Badge tone="warn" icon={TriangleAlert}>None switched on</Badge>}{notes[section.href] !== undefined && <span className="text-soft tabular-nums">{notes[section.href]}</span>}<ChevronRight className="size-4 flex-none text-faint" aria-hidden="true" /></Link></li>)}</ul> : <EmptyState icon={LockKeyhole} title="Nothing to manage">Your role does not include any administration. Ask an administrator if it should.</EmptyState>}</section>
      {can('roles.manage') && <Panel title="Latest changes" action={<Link className="link text-sm" href="/administration/audit">Audit log</Link>}>{now ? <Loaded request={audit} empty={<EmptyState title="No changes recorded yet" />}>{(logs) => <ul className="rows">{logs.slice(0, 6).map((log) => <li className="px-4 py-3 sm:px-5" key={log.id}><p><span className="font-semibold">{log.actorName || 'System'}</span> <span className="text-soft">{auditAction(log.action).replace(/^./, (letter) => letter.toLowerCase())}</span></p><p className="truncate text-[0.8125rem] text-faint">{[when(log.createdAt, now), auditDetail(log)].filter(Boolean).join('. ')}</p></li>)}</ul>}</Loaded> : <ListSkeleton />}</Panel>}
    </div>
  </>;
}
