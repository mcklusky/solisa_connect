import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, taskComments, tasks } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { requireAssignee, requireTask, tellMembers } from '../../../../src/server/tasks';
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
    const title = input.title || task.title;
    await db.batch([
      db.update(tasks).set(input).where(eq(tasks.id, id)),
      ...given ? await tellMembers(task, [input.assigneeId], user, 'gave you a task', title) : [],
      ...input.status === 'done' && task.status !== 'done' ? await tellMembers(task, [task.createdBy], user, 'finished a task', title) : []
    ]);
    return jsonOk(await requireTask(id, user.id));
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const task = await requireTask(id, user.id);
    if (task.projectId && ![task.createdBy, task.projectOwnerId].includes(user.id)) throw httpError(403, 'Only the person who added this task or the project owner can delete it');
    await db.batch([
      db.delete(taskComments).where(eq(taskComments.taskId, id)),
      db.delete(tasks).where(eq(tasks.id, id)),
      // A private task stays private, so only shared ones are recorded.
      ...task.projectId ? [db.insert(auditLogs).values({ actorUserId: user.id, action: 'task.deleted', entityType: 'task', entityId: id, metadata: JSON.stringify({ name: task.title }) })] : []
    ]);
    return jsonOk({ id });
  } catch (error) { return jsonError(error); }
}
