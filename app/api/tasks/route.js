import { and, eq, isNull, or } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { projects, tasks } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../src/server/http';
import { checkRepeat, findTasks, parentTasks, requireAssignee, requireProject, requireTask, tellMembers } from '../../../src/server/tasks';
import { createTaskSchema } from '../../../src/server/validation/tasks';

// Everything this person has to do: their own private tasks, and the ones given to them in a project that is still open.
// The subtasks of those tasks come with them, whoever they were given to.
export async function GET() {
  try {
    const { user } = await requireSession();
    return jsonOk(await findTasks(user.id, and(or(eq(tasks.assigneeId, user.id), eq(parentTasks.assigneeId, user.id)), or(isNull(tasks.projectId), eq(projects.status, 'active')))));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    const input = createTaskSchema.parse(await request.json());
    const parent = input.parentId && await requireTask(input.parentId, user.id);
    if (parent?.parentId) throw httpError(400, 'A subtask cannot have subtasks of its own');
    const task = { ...input, id: crypto.randomUUID(), projectId: parent ? parent.projectId : input.projectId, repeatDay: input.repeat && input.dueAt?.getUTCDate() };
    checkRepeat(task);
    if (task.assigneeId && !task.projectId) throw httpError(400, 'Only a task in a project can be given to someone else');
    if (input.projectId && !parent) await requireProject(input.projectId, user.id);
    if (task.assigneeId) await requireAssignee(task.projectId, task.assigneeId);
    await db.batch([
      db.insert(tasks).values({ ...task, assigneeId: task.projectId ? task.assigneeId : user.id, createdBy: user.id }),
      ...await tellMembers(task, [task.assigneeId], user, 'gave you a task', task.title)
    ]);
    return jsonOk(await requireTask(task.id, user.id));
  } catch (error) { return jsonError(error); }
}
