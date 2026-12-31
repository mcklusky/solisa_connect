'use client';

import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { auditAction, auditDetail } from '../../../../src/components/audit';
import { DataTable } from '../../../../src/components/data-table';
import { when } from '../../../../src/components/format';
import { EmptyState, Field, ListSkeleton, Loaded, PageHeader } from '../../../../src/components/ui';
import { useApi, useNow } from '../../../../src/components/use-api';

export default function AuditPage() {
  const audit = useApi('/api/audit-logs'); const now = useNow(); const [query, setQuery] = useState('');
  const visible = audit.data?.filter((log) => `${log.actorName || 'System'} ${auditAction(log.action)} ${auditDetail(log)}`.toLowerCase().includes(query.trim().toLowerCase())) || [];
  const columns = [
    { label: 'What happened', lead: true, render: (log) => <span className="font-semibold text-ink">{auditAction(log.action)}</span> },
    { label: 'Who', render: (log) => log.actorName || 'System' },
    { label: 'Details', render: (log) => auditDetail(log) },
    { label: 'When', render: (log) => <time className="whitespace-nowrap" dateTime={log.createdAt}>{when(log.createdAt, now)}</time> }
  ];
  return <>
    <PageHeader title="Audit log" description="The latest 100 security-sensitive changes. Entries cannot be edited here." />
    <section className="panel overflow-hidden" aria-label="Audit log">
      <div className="border-b border-line p-3"><Field className="sm:w-80" label="Search the audit log" hideLabel type="search" placeholder="Search by person or change" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      {now ? <Loaded request={audit} rows={6} empty={<EmptyState icon={ScrollText} title="No changes recorded yet" />}>{() => visible.length ? <DataTable caption="Audit log" columns={columns} rows={visible} /> : <EmptyState icon={ScrollText} title="Nothing matches">Try a name, or a word like “role” or “network”.</EmptyState>}</Loaded> : <ListSkeleton />}
    </section>
  </>;
}
