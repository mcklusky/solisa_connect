import { asc, eq, getTableColumns } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { taskComments, users } from '../../../../../src/db/schema';
import { requireSession } from '../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { requireTask, tellMembers } from '../../../../../src/server/tasks';
import { taskCommentSchema } from '../../../../../src/server/validation/tasks';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    await requireTask(id, user.id);
    return jsonOk(await db.select({ ...getTableColumns(taskComments), authorName: users.name }).from(taskComments).innerJoin(users, eq(users.id, taskComments.authorId)).where(eq(taskComments.taskId, id)).orderBy(asc(taskComments.createdAt)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const task = await requireTask(id, user.id);
    const { body } = taskCommentSchema.parse(await request.json());
    const [[comment]] = await db.batch([
      db.insert(taskComments).values({ taskId: id, authorId: user.id, body }).returning(),
      ...await tellMembers(task, [task.assigneeId, task.createdBy], user, `commented on ${task.title}`, body.length > 200 ? `${body.slice(0, 200)}…` : body)
    ]);
    return jsonOk({ ...comment, authorName: user.name });
  } catch (error) { return jsonError(error); }
}
