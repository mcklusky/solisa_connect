import { and, eq } from 'drizzle-orm';
import { db } from '../../../../../../src/db/client';
import { auditLogs, projectMembers, tasks } from '../../../../../../src/db/schema';
import { requireSession } from '../../../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../../../src/server/http';
import { requireProject } from '../../../../../../src/server/tasks';

export async function DELETE(request, { params }) {
  try {
    const { id, userId } = await params;
    const { user } = await requireSession();
    const { name, ownerId } = await requireProject(id, user.id);
    const leaving = userId === user.id;
    if (!leaving && ownerId !== user.id) throw httpError(403, 'Only the project owner can remove people');
    if (userId === ownerId) throw httpError(409, 'You own this project, so you cannot leave it. Archive it when it is finished');
    const [removed] = await db.select().from(projectMembers).where(and(eq(projectMembers.projectId, id), eq(projectMembers.userId, userId)));
    if (!removed) throw httpError(404, 'This person is not in the project');
    // Their tasks stay in the project with nobody assigned, so the work is not lost with them.
    await db.batch([
      db.delete(projectMembers).where(and(eq(projectMembers.projectId, id), eq(projectMembers.userId, userId))),
      db.update(tasks).set({ assigneeId: null }).where(and(eq(tasks.projectId, id), eq(tasks.assigneeId, userId))),
      db.insert(auditLogs).values({ actorUserId: user.id, action: leaving ? 'project.left' : 'project.member_removed', entityType: 'project', entityId: id, metadata: JSON.stringify({ name, userId }) })
    ]);
    return jsonOk({ userId });
  } catch (error) { return jsonError(error); }
}
