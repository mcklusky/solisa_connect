import { and, eq, isNull, or } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { projects, tasks } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { findTasks, requireAssignee, requireProject, requireTask, tellMembers } from '../../../src/server/tasks';
import { createTaskSchema } from '../../../src/server/validation/tasks';

// Everything this person has to do: their own private tasks, and the ones given to them in a project that is still open.
export async function GET() {
  try {
    const { user } = await requireSession();
    return jsonOk(await findTasks(user.id, and(eq(tasks.assigneeId, user.id), or(isNull(tasks.projectId), eq(projects.status, 'active')))));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    const input = createTaskSchema.parse(await request.json());
    if (input.projectId) await requireProject(input.projectId, user.id);
    if (input.assigneeId) await requireAssignee(input.projectId, input.assigneeId);
    const id = crypto.randomUUID();
    await db.batch([
      db.insert(tasks).values({ ...input, id, assigneeId: input.projectId ? input.assigneeId : user.id, createdBy: user.id }),
      ...await tellMembers({ ...input, id }, [input.assigneeId], user, 'gave you a task', input.title)
    ]);
    return jsonOk(await requireTask(id, user.id));
  } catch (error) { return jsonError(error); }
}
