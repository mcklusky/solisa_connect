import { and, desc, eq, getTableColumns, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { db } from '../db/client';
import { notifications, projectMembers, projects, taskComments, tasks, users } from '../db/schema';
import { httpError } from './http';

// Every read of a task goes through here: tasks in a project are for its members, and any other task is private to its owner.
export const findTasks = (userId, condition) => db.select({ ...getTableColumns(tasks), projectName: projects.name, projectStatus: projects.status, projectOwnerId: projects.ownerId, assigneeName: users.name, comments: db.$count(taskComments, eq(taskComments.taskId, tasks.id)) }).from(tasks)
  .leftJoin(projects, eq(projects.id, tasks.projectId))
  .leftJoin(projectMembers, and(eq(projectMembers.projectId, tasks.projectId), eq(projectMembers.userId, userId)))
  .leftJoin(users, eq(users.id, tasks.assigneeId))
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

// Queries for db.batch, so a change and the notifications about it are saved together. Only members are told, and never about their own actions.
export async function tellMembers({ id, projectId }, userIds, actor, title, body) {
  const wanted = userIds.filter(Boolean);
  if (!projectId || !wanted.length) return [];
  const people = await db.select({ userId: projectMembers.userId }).from(projectMembers).where(and(eq(projectMembers.projectId, projectId), inArray(projectMembers.userId, wanted), ne(projectMembers.userId, actor.id)));
  return people.length ? [db.insert(notifications).values(people.map(({ userId }) => ({ userId, type: 'task', title: `${actor.name} ${title}`, body, href: `/projects/${projectId}?task=${id}` })))] : [];
}
