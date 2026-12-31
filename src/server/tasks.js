import { and, desc, eq, exists, getTableColumns, inArray, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../db/client';
import { notifications, projectMembers, projects, taskComments, tasks, users } from '../db/schema';
import { httpError } from './http';

export const parentTasks = alias(tasks, 'parent_tasks');

// Every read of a task goes through here: tasks in a project are for its members, and any other task is private to its owner.
export const findTasks = (userId, condition) => db.select({ ...getTableColumns(tasks), projectName: projects.name, projectStatus: projects.status, projectOwnerId: projects.ownerId, assigneeName: users.name, parentTitle: parentTasks.title, comments: db.$count(taskComments, eq(taskComments.taskId, tasks.id)) }).from(tasks)
  .leftJoin(projects, eq(projects.id, tasks.projectId))
  .leftJoin(projectMembers, and(eq(projectMembers.projectId, tasks.projectId), eq(projectMembers.userId, userId)))
  .leftJoin(users, eq(users.id, tasks.assigneeId))
  .leftJoin(parentTasks, eq(parentTasks.id, tasks.parentId))
  .where(and(condition, or(isNotNull(projectMembers.userId), and(isNull(tasks.projectId), or(eq(tasks.assigneeId, userId), eq(tasks.createdBy, userId))))))
  .orderBy(desc(tasks.createdAt));

export async function requireTask(id, userId) {
  const [task] = await findTasks(userId, eq(tasks.id, id));
  if (!task) throw httpError(404, 'Task not found');
  return task;
}

export async function requireProject(id, userId) {
  const [project] = await db.select(getTableColumns(projects)).from(projects).innerJoin(projectMembers, and(eq(projectMembers.projectId, projects.id), eq(projectMembers.userId, userId))).where(eq(projects.id, id));
  if (!project) throw httpError(404, 'Project not found');
  return project;
}
// shortcut: a project whose owner has left keeps working but cannot gain or lose people; add handing it over when that happens.
export async function requireProjectOwner(id, userId, message) {
  const project = await requireProject(id, userId);
  if (project.ownerId !== userId) throw httpError(403, message);
  return project;
}

export async function requireAssignee(projectId, userId) {
  const [member] = await db.select({ id: users.id }).from(projectMembers).innerJoin(users, eq(users.id, projectMembers.userId)).where(and(eq(projectMembers.projectId, projectId), eq(users.id, userId), eq(users.active, true)));
  if (!member) throw httpError(400, 'Add this person to the project before giving them a task');
}

export function checkRepeat({ parentId, dueAt, repeat }) {
  if (repeat && parentId) throw httpError(400, 'A subtask repeats with the task it belongs to, not on its own');
  if (repeat && !dueAt) throw httpError(400, 'A repeating task needs a due date');
}

const DAY = 86_400_000;
const STEP_DAYS = { daily: 1, weekdays: 1, weekly: 7, monthly: 31 };
// The first date after this one that is still ahead. Accra keeps UTC all year, so steps in UTC are the hospital's own days.
export function nextDue({ dueAt, repeat, repeatDay }, now = new Date()) {
  const after = (steps) => {
    const date = new Date(dueAt);
    if (repeat !== 'monthly') { date.setUTCDate(date.getUTCDate() + steps * STEP_DAYS[repeat]); return date; }
    date.setUTCMonth(date.getUTCMonth() + steps + 1, 0); // the last day of that month
    if (repeatDay < date.getUTCDate()) date.setUTCDate(repeatDay);
    return date;
  };
  let steps = Math.max(1, Math.floor((now - dueAt) / (STEP_DAYS[repeat] * DAY))); // skips most of a long gap at once
  while (after(steps) <= now || (repeat === 'weekdays' && [0, 6].includes(after(steps).getUTCDay()))) steps += 1;
  return after(steps);
}

// Queries for db.batch that add a finished task again, subtasks included. They must follow the update that finishes it, which locks the task:
// the last query stops the finished one repeating, so two people finishing it at once still add it only once.
export function repeatTask({ id, dueAt }, next) {
  const columns = getTableColumns(tasks); const nextId = crypto.randomUUID(); const todo = sql`'todo'`;
  return [
    db.insert(tasks).select(db.select({ ...columns, id: sql`${nextId}::uuid`, status: todo, dueAt: sql`${next.toISOString()}::timestamptz`, createdAt: sql`now()` }).from(tasks).where(and(eq(tasks.id, id), isNotNull(tasks.repeat)))),
    db.insert(tasks).select(db.select({ ...columns, id: sql`gen_random_uuid()`, parentId: sql`${nextId}::uuid`, status: todo, dueAt: sql`${tasks.dueAt} + ${next - dueAt}::float8 * interval '1 millisecond'` }).from(tasks).where(and(eq(tasks.parentId, id), exists(db.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, nextId)))))),
    db.update(tasks).set({ repeat: null }).where(eq(tasks.id, id))
  ];
}

// Queries for db.batch, so a change and the notifications about it are saved together. Only members are told, and never about their own actions.
export async function tellMembers({ id, projectId }, userIds, actor, title, body) {
  const wanted = userIds.filter(Boolean);
  if (!projectId || !wanted.length) return [];
  const people = await db.select({ userId: projectMembers.userId }).from(projectMembers).where(and(eq(projectMembers.projectId, projectId), inArray(projectMembers.userId, wanted), ne(projectMembers.userId, actor.id)));
  return people.length ? [db.insert(notifications).values(people.map(({ userId }) => ({ userId, type: 'task', title: `${actor.name} ${title}`, body, href: `/projects/${projectId}?task=${id}` })))] : [];
}
