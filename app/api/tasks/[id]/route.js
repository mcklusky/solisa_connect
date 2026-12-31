import { and, eq, inArray, ne, or } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, taskComments, tasks } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { checkRepeat, nextDue, repeatTask, requireAssignee, requireTask, tellMembers } from '../../../../src/server/tasks';
import { updateTaskSchema } from '../../../../src/server/validation/tasks';

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const task = await requireTask(id, user.id);
    const input = updateTaskSchema.parse(await request.json());
    if (input.assigneeId !== undefined && !task.projectId) throw httpError(400, 'Only a task in a project can be given to someone else');
    const given = input.assigneeId && input.assigneeId !== task.assigneeId;
    if (given) await requireAssignee(task.projectId, input.assigneeId);
    const saved = { ...task, ...input };
    checkRepeat(saved);
    if (saved.repeat && (saved.repeat !== task.repeat || +saved.dueAt !== +task.dueAt)) input.repeatDay = saved.repeatDay = saved.dueAt.getUTCDate();
    const finished = input.status === 'done' && task.status !== 'done';
    const left = finished && await db.$count(tasks, and(eq(tasks.parentId, id), ne(tasks.status, 'done')));
    if (left) throw httpError(409, `Finish its subtasks first. ${left} still open.`);
    const nextDueAt = saved.status === 'done' && saved.repeat ? nextDue(saved) : null;
    await db.batch([
      db.update(tasks).set(input).where(eq(tasks.id, id)),
      ...nextDueAt ? repeatTask(saved, nextDueAt) : [],
      ...given ? await tellMembers(task, [input.assigneeId], user, 'gave you a task', saved.title) : [],
      ...finished ? await tellMembers(task, [task.createdBy], user, 'finished a task', saved.title) : []
    ]);
    return jsonOk({ ...await requireTask(id, user.id), ...(nextDueAt && { nextDueAt }) });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const task = await requireTask(id, user.id);
    if (task.projectId && ![task.createdBy, task.projectOwnerId].includes(user.id)) throw httpError(403, 'Only the person who added this task or the project owner can delete it');
    const withSubtasks = or(eq(tasks.id, id), eq(tasks.parentId, id));
    await db.batch([
      db.delete(taskComments).where(inArray(taskComments.taskId, db.select({ id: tasks.id }).from(tasks).where(withSubtasks))),
      db.delete(tasks).where(withSubtasks),
      // A private task stays private, so only shared ones are recorded.
      ...task.projectId ? [db.insert(auditLogs).values({ actorUserId: user.id, action: 'task.deleted', entityType: 'task', entityId: id, metadata: JSON.stringify({ name: task.title }) })] : []
    ]);
    return jsonOk({ id });
  } catch (error) { return jsonError(error); }
}
