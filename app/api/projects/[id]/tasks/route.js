import { eq } from 'drizzle-orm';
import { tasks } from '../../../../../src/db/schema';
import { requireSession } from '../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { findTasks, requireProject } from '../../../../../src/server/tasks';

// shortcut: a project's whole history is served at once; page the finished tasks when a project passes a few thousand.
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    await requireProject(id, user.id);
    return jsonOk(await findTasks(user.id, eq(tasks.projectId, id)));
  } catch (error) { return jsonError(error); }
}
