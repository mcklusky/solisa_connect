'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SquareKanban } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { CreateDialog } from '../../../src/components/dialog';
import { people, plural } from '../../../src/components/format';
import { PROJECTS, ProjectForm } from '../../../src/components/project-form';
import { EmptyState, Loaded, PageHeader, Tabs } from '../../../src/components/ui';
import { reload, useApi } from '../../../src/components/use-api';

function ProjectRow({ project }) {
  return <Link className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3.5 hover:bg-sunken sm:px-5" href={`/projects/${project.id}`}>
    <span className="min-w-0 basis-64 grow"><span className="block font-semibold wrap-anywhere">{project.name}</span>{project.description && <span className="line-clamp-1 text-sm text-soft">{project.description}</span>}</span>
    <span className="text-sm text-soft tabular-nums">{project.open ? `${project.open} open` : 'Nothing open'}{project.overdue > 0 && <span className="font-semibold text-bad">, {project.overdue} overdue</span>}, {people(project.members)}</span>
  </Link>;
}

export default function ProjectsPage() {
  const projects = useApi(PROJECTS); const router = useRouter(); const [view, setView] = useState('active');
  const inView = (status) => projects.data?.filter((project) => project.status === status) || [];
  const archived = inView('archived').length; const visible = inView(archived ? view : 'active');
  async function create(values) { const { id } = await apiRequest(PROJECTS, 'POST', values); await reload(PROJECTS); router.push(`/projects/${id}`); }
  return <>
    <PageHeader title="Projects" description="Work you share with colleagues. Only the people in a project can see it."><CreateDialog label="New project" description="You will be its owner and can add people next.">{(close) => <ProjectForm submitLabel="Create project" onSave={create} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel overflow-hidden" aria-label="Projects">
      {archived > 0 && <div className="border-b border-line p-2"><Tabs label="Show" value={view} onChange={setView} options={[['active', 'Active', inView('active').length], ['archived', 'Archived', archived]]} /></div>}
      <Loaded request={projects}>{() => visible.length ? <><p className="sr-only" role="status">{plural(visible.length, 'project')}</p><div className="rows">{visible.map((project) => <ProjectRow project={project} key={project.id} />)}</div></> : <EmptyState icon={SquareKanban} title="No projects yet">Start one for a ward, a team or a piece of work, then add people and give out tasks.</EmptyState>}</Loaded>
    </section>
  </>;
}
