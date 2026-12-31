'use client';

import { Suspense, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Archive, ArchiveRestore, MessageSquare, MoreHorizontal, Pencil, SquareKanban, UserRound, Users } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { ConfirmDialog, CreateDialog, Dialog } from '../../../../src/components/dialog';
import { people } from '../../../../src/components/format';
import Members from '../../../../src/components/members';
import { MenuItem, Popover } from '../../../../src/components/menu';
import { PROJECTS, ProjectForm } from '../../../../src/components/project-form';
import { byDue, Due, Priority, Progress, STATUSES, TaskDetails, TaskForm, useTasks } from '../../../../src/components/tasks';
import { toast } from '../../../../src/components/toast';
import { Avatar, Button, EmptyState, ErrorState, Field, ListSkeleton, Loaded, PageHeader } from '../../../../src/components/ui';
import { useAccount, useApi, useNow, useRefresh } from '../../../../src/components/use-api';

const DONE_SHOWN = 10;

function Card({ task, items, now, onOpen }) {
  const done = task.status === 'done';
  return <li className="grid gap-1.5 rounded-lg border border-line bg-surface p-3" draggable onDragStart={(event) => event.dataTransfer.setData('text/plain', task.id)}>
    <button className={`hit text-left font-semibold wrap-anywhere hover:text-primary hover:underline ${done ? 'text-faint line-through' : ''}`} type="button" onClick={() => onOpen(task)}>{task.title}</button>
    <Due task={task} now={now} />
    <Progress task={task} items={items} now={now} />
    <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-soft">
      <span className="flex min-w-0 items-center gap-1.5">{task.assigneeName ? <><Avatar name={task.assigneeName} className="size-6 text-[0.625rem]" /><span className="truncate">{task.assigneeName}</span></> : <><UserRound className="size-4 text-faint" aria-hidden="true" />Nobody yet</>}</span>
      <span className="flex items-center gap-2">{task.comments > 0 && <span className="flex items-center gap-1 tabular-nums"><MessageSquare className="size-3.5" aria-hidden="true" />{task.comments}<span className="sr-only"> comments</span></span>}<Priority task={task} /></span>
    </div>
  </li>;
}

// Dragging is a shortcut for a mouse. The status field in the task's details does the same with a keyboard or a finger.
function Column({ status, label, tasks, items, now, onOpen, onDrop }) {
  const [over, setOver] = useState(false); const [all, setAll] = useState(false);
  const shown = status === 'done' && !all ? tasks.slice(0, DONE_SHOWN) : tasks;
  return <section className={`min-w-0 rounded-xl bg-sunken p-2 ${over ? 'outline-2 outline-primary' : ''}`} aria-label={label} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOver(false); }} onDrop={(event) => { event.preventDefault(); setOver(false); onDrop(event.dataTransfer.getData('text/plain'), status); }}>
    <h2 className="flex items-baseline justify-between px-2 pt-1 pb-2 text-sm">{label}<span className="font-medium text-soft tabular-nums">{tasks.length}</span></h2>
    {shown.length ? <ul className="grid gap-2">{shown.map((task) => <Card task={task} items={items} now={now} onOpen={onOpen} key={task.id} />)}</ul> : <p className="px-2 pb-2 text-sm text-soft">Nothing here.</p>}
    {shown.length < tasks.length && <Button variant="quiet" size="sm" className="mt-2 w-full" onClick={() => setAll(true)}>Show all {tasks.length}</Button>}
  </section>;
}

function Board({ tasks, items, members, now, onOpen }) {
  const [person, setPerson] = useState('');
  const theirs = (task) => !person || (person === 'nobody' ? !task.assigneeId : task.assigneeId === person);
  // Subtasks stay on their task's card, so someone's card also shows when only one of its subtasks is theirs.
  const visible = items.filter((task) => !task.parentId && (theirs(task) || items.some((item) => item.parentId === task.id && theirs(item)))).sort(byDue(now));
  const drop = (id, status) => { const task = items.find((item) => item.id === id); if (task && task.status !== status) tasks.change(task, { status }); };
  return <>
    <Field className="mb-4 sm:w-64" label="Show tasks for" hideLabel as="select" value={person} onChange={(event) => setPerson(event.target.value)} options={[['', 'Everyone’s tasks'], ...(members.data || []).map(({ userId, name }) => [userId, name]), ['nobody', 'Nobody yet']]} />
    <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">{STATUSES.map(([status, label]) => <Column status={status} label={label} tasks={visible.filter((task) => task.status === status)} items={items} now={now} onOpen={onOpen} onDrop={drop} key={status} />)}</div>
  </>;
}

function Project() {
  const { id } = useParams(); const openId = useSearchParams().get('task');
  const account = useAccount(); const now = useNow(); const projects = useApi(PROJECTS); const tasks = useTasks(id); const members = useApi(`${PROJECTS}/${id}/members`);
  const [showMembers, setShowMembers] = useState(false); const [editing, setEditing] = useState(false); const [confirming, setConfirming] = useState(null);
  useRefresh(`${PROJECTS}/${id}/tasks`, 30_000);
  const project = projects.data?.find((item) => item.id === id);
  if (!project) return projects.data ? <><PageHeader title="Project" /><div className="panel"><EmptyState icon={SquareKanban} title="You are not in this project" action={<Button href="/projects" variant="secondary" size="sm">Your projects</Button>}>Ask its owner to add you.</EmptyState></div></> : <div className="panel">{projects.error ? <ErrorState error={projects.error} onRetry={projects.reload} /> : <ListSkeleton />}</div>;

  const owner = project.ownerId === account?.id; const archived = project.status === 'archived';
  const selected = tasks.data?.find((task) => task.id === openId);
  const save = async (values, note) => { await apiRequest(`${PROJECTS}/${id}`, 'PATCH', values); await projects.reload(); toast(note); };
  // Kept in the address, so a notification can link to a task and Back closes it.
  const open = (task) => window.history.pushState(null, '', `/projects/${id}?task=${task.id}`);
  const close = () => window.history.replaceState(null, '', `/projects/${id}`);
  const archive = { title: `Archive ${project.name}?`, body: 'Its open tasks leave everyone’s task list. Nothing is deleted, and you can restore it from the Archived tab.', action: 'Archive project', run: () => save({ status: 'archived' }, 'Project archived') };
  return <>
    <PageHeader title={project.name} description={project.description}>
      <Button variant="secondary" icon={Users} onClick={() => setShowMembers(true)} aria-label={`${people(project.members)} in this project`}>{project.members}</Button>
      {!archived && <CreateDialog label="New task">{(done) => <Loaded request={members}>{(list) => <TaskForm members={list} onSave={tasks.create} onClose={done} />}</Loaded>}</CreateDialog>}
      {owner && <Popover className="btn btn-icon max-sm:flex-none!" label="More for this project" trigger={<MoreHorizontal aria-hidden="true" />}><MenuItem icon={Pencil} onClick={() => setEditing(true)}>Edit name and purpose</MenuItem>{!archived && <MenuItem icon={Archive} onClick={() => setConfirming(archive)}>Archive project</MenuItem>}</Popover>}
    </PageHeader>
    {archived && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sunken px-4 py-3 sm:px-5"><p>This project is archived, so its tasks are not on anyone’s task list.</p>{owner && <Button variant="secondary" size="sm" icon={ArchiveRestore} onClick={() => save({ status: 'active' }, 'Project restored').catch((error) => toast(error.message, true))}>Restore</Button>}</div>}
    {now && <Loaded request={tasks} empty={<div className="panel"><EmptyState icon={SquareKanban} title="No tasks yet">{project.members === 1 ? 'Only you are here so far. Add people, then give out the first task.' : 'Add the first task and choose who will do it.'}</EmptyState></div>}>{(items) => <Board tasks={tasks} items={items} members={members} now={now} onOpen={open} />}</Loaded>}
    <Dialog drawer open={Boolean(selected)} onClose={close} title={selected?.title || ''}>{selected && <TaskDetails task={selected} tasks={tasks} onOpen={open} key={selected.id} />}</Dialog>
    <Dialog open={editing} onClose={() => setEditing(false)} title="Edit project">{editing && <ProjectForm project={project} submitLabel="Save changes" onSave={({ name, description = null }) => save({ name, description }, 'Project saved')} onClose={() => setEditing(false)} />}</Dialog>
    <Members kind="project" group={project} admin={owner} open={showMembers} onClose={() => { setShowMembers(false); tasks.reload(); }} />
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </>;
}

export default function ProjectPage() { return <Suspense fallback={<div className="panel"><ListSkeleton /></div>}><Project /></Suspense>; }
