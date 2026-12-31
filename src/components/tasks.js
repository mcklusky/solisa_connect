'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CircleAlert, CircleSlash, Flame, Pencil, Trash2 } from 'lucide-react';
import { apiRequest } from './api-request';
import { ConfirmDialog, Form } from './dialog';
import { dayKey, daysBetween, inSentence, relativeDay, time, when } from './format';
import { toast } from './toast';
import { Badge, Button, Field, Loaded } from './ui';
import { useAccount, useApi, useNow } from './use-api';

const TASKS = '/api/tasks';
export const STATUSES = [['todo', 'To do'], ['in_progress', 'In progress'], ['blocked', 'Blocked'], ['done', 'Done']];
export const PRIORITIES = [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['urgent', 'Urgent']];

// Someone's own list, or every task in one project.
export function useTasks(projectId) {
  const request = useApi(projectId ? `/api/projects/${projectId}/tasks` : TASKS);
  const replace = (task) => request.update((tasks) => tasks.map((item) => item.id === task.id ? { ...item, ...task } : item));
  const save = async (task, values) => replace(await apiRequest(`${TASKS}/${task.id}`, 'PATCH', values));
  return {
    ...request, replace,
    // Moves on screen at once; a refused change goes back to what the server has.
    change: async (task, values) => { replace({ id: task.id, ...values }); try { await save(task, values); if (!projectId && 'assigneeId' in values) request.reload(); } catch (error) { toastError(error); request.reload(); } },
    save: async (task, values) => { await save(task, values); toast('Task saved'); },
    create: async (values) => { const task = await apiRequest(TASKS, 'POST', { ...values, ...(projectId && { projectId }) }); request.update((tasks) => [task, ...tasks]); toast('Task added'); },
    remove: async (task) => { await apiRequest(`${TASKS}/${task.id}`, 'DELETE'); request.update((tasks) => tasks.filter(({ id }) => id !== task.id)); toast('Task deleted'); }
  };
}
const toastError = (error) => toast(`Not saved. ${error.message}`, true);

export function dueState(task, now) {
  if (!task.dueAt || task.status === 'done') return 'none';
  if (new Date(task.dueAt) < now) return 'overdue';
  return dayKey(task.dueAt) === dayKey(now) ? 'today' : daysBetween(now, task.dueAt) <= 14 ? 'soon' : 'later';
}
const RANK = { overdue: 0, today: 1, soon: 2, later: 3, none: 4 };
export const byDue = (now) => (a, b) => RANK[dueState(a, now)] - RANK[dueState(b, now)] || (a.dueAt || '9').localeCompare(b.dueAt || '9');

export function Due({ task, now }) {
  const due = dueState(task, now);
  return task.dueAt ? <p className={`text-sm ${due === 'overdue' ? 'font-semibold text-bad' : 'text-soft'}`}>{due === 'overdue' ? 'Overdue: ' : 'Due '}{inSentence(relativeDay(task.dueAt, now))}, {time(task.dueAt)}</p> : null;
}
export function Priority({ task }) {
  if (task.status === 'done') return null;
  return { urgent: <Badge tone="bad" icon={Flame}>Urgent</Badge>, high: <Badge tone="warn" icon={CircleAlert}>High</Badge> }[task.priority] || null;
}

export function TaskRow({ task, now, onChange, onOpen }) {
  const done = task.status === 'done';
  return <div className="flex items-start gap-x-3 gap-y-2 px-4 py-3 max-sm:flex-wrap sm:px-5">
    <input className="check mt-0.5 pointer-coarse:-mt-0.5" type="checkbox" checked={done} aria-label={`Done: ${task.title}`} onChange={() => onChange(task, { status: done ? 'todo' : 'done' })} />
    <div className="min-w-0 flex-1">
      {onOpen ? <button className={`hit text-left font-semibold hover:text-primary hover:underline ${done ? 'text-faint line-through' : ''}`} type="button" onClick={() => onOpen(task)}>{task.title}</button> : <p className={`font-semibold ${done ? 'text-faint line-through' : ''}`}>{task.title}</p>}
      <Due task={task} now={now} />
      {task.projectName && <p className="text-sm text-faint">{task.projectName}</p>}
    </div>
    <span className="flex flex-wrap gap-1.5 empty:hidden max-sm:w-full max-sm:pl-9">{task.status === 'blocked' && <Badge tone="bad" icon={CircleSlash}>Blocked</Badge>}{task.status === 'in_progress' && <Badge tone="info">In progress</Badge>}<Priority task={task} /></span>
  </div>;
}

const NOBODY = ['', 'Nobody yet'];
// Adds a task, or edits the one given. In a project, "members" are the people who can do it.
export function TaskForm({ task, members, onSave, onClose }) {
  async function submit({ title, description = null, priority, date, clock, assigneeId = null }) {
    // Accra is UTC all year, so the time typed is the time stored.
    await onSave({ title, description, priority, dueAt: date ? `${date}T${clock || '17:00'}:00.000Z` : null, ...(members && { assigneeId }) });
    onClose();
  }
  return <Form submitLabel={task ? 'Save changes' : 'Add task'} onCancel={onClose} onSubmit={submit}>
    <Field label="What needs doing" name="title" minLength={2} maxLength={200} defaultValue={task?.title} required autoFocus />
    <Field label="Details" as="textarea" name="description" maxLength={5000} defaultValue={task?.description || ''} />
    {members && <Field label="Who will do it" as="select" name="assigneeId" options={[NOBODY, ...members.map(({ userId, name }) => [userId, name])]} />}
    <div className={`grid gap-4 ${task ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>{!task && <Field label="Priority" as="select" name="priority" options={PRIORITIES} defaultValue="medium" required />}<Field label="Due date" type="date" name="date" defaultValue={task?.dueAt && dayKey(task.dueAt)} /><Field label="Time" type="time" name="clock" defaultValue={task?.dueAt ? time(task.dueAt) : '17:00'} /></div>
  </Form>;
}

export function TaskDetails({ task, tasks }) {
  const account = useAccount(); const now = useNow(); const comments = useApi(`${TASKS}/${task.id}/comments`); const members = useApi(task.projectId && `/api/projects/${task.projectId}/members`);
  const [sent, setSent] = useState(0); const [editing, setEditing] = useState(false); const [confirming, setConfirming] = useState(null);
  const canDelete = !task.projectId || [task.createdBy, task.projectOwnerId].includes(account?.id);
  if (editing) return <TaskForm task={task} onSave={(values) => tasks.save(task, values)} onClose={() => setEditing(false)} />;
  // Someone who has left the hospital can still be named on a task.
  const assignees = [NOBODY, ...(members.data || []).map(({ userId, name }) => [userId, name])];
  if (task.assigneeId && !assignees.some(([id]) => id === task.assigneeId)) assignees.push([task.assigneeId, task.assigneeName || '']);
  const pick = (label, key, options) => <Field label={label} as="select" options={options} value={task[key] || ''} required onChange={(event) => tasks.change(task, { [key]: event.target.value || null })} />;
  return <div className="grid gap-6">
    <div className="grid grid-cols-2 gap-4">{pick('Status', 'status', STATUSES)}{pick('Priority', 'priority', PRIORITIES)}{task.projectId && <div className="col-span-2">{pick('Assigned to', 'assigneeId', assignees)}</div>}</div>
    <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">{task.projectId && <><dt className="text-faint">Project</dt><dd><Link className="link" href={`/projects/${task.projectId}`}>{task.projectName}</Link></dd></>}<dt className="text-faint">Due</dt><dd>{task.dueAt ? `${relativeDay(task.dueAt, now || new Date())}, ${time(task.dueAt)}` : 'No date'}</dd><dt className="text-faint">Details</dt><dd className="whitespace-pre-wrap wrap-anywhere">{task.description || 'None'}</dd></dl>
    <div className="flex flex-wrap gap-2"><Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>{canDelete && <Button variant="secondary" size="sm" icon={Trash2} onClick={() => setConfirming({ title: 'Delete this task?', body: `“${task.title}” and its comments will be gone for good${task.projectId ? ', for everyone in the project' : ''}.`, action: 'Delete task', danger: true, run: () => tasks.remove(task) })}>Delete</Button>}</div>
    <section className="grid gap-3"><h3>Comments</h3>
      <Loaded request={comments} rows={1} empty={<p className="text-sm text-soft">No comments yet.</p>}>{(items) => <ul className="grid gap-3">{items.map((comment) => <li className="rounded-lg bg-sunken px-3.5 py-2.5" key={comment.id}><p className="text-[0.8125rem] text-faint"><strong className="text-ink">{comment.authorName}</strong> {now && when(comment.createdAt, now)}</p><p className="whitespace-pre-wrap wrap-anywhere">{comment.body}</p></li>)}</ul>}</Loaded>
      <Form key={sent} submitLabel="Add comment" onSubmit={async ({ body }) => { const comment = await apiRequest(`${TASKS}/${task.id}/comments`, 'POST', { body }); comments.update((items) => [...items, comment]); tasks.replace({ id: task.id, comments: task.comments + 1 }); setSent(sent + 1); }}><Field label="Add a comment" hideLabel as="textarea" name="body" placeholder="Add a comment" maxLength={5000} required /></Form>
    </section>
    <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
  </div>;
}
