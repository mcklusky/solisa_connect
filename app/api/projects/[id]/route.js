import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, projects } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { requireProjectOwner } from '../../../../src/server/tasks';
import { updateProjectSchema } from '../../../../src/server/validation/projects';

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const { name } = await requireProjectOwner(id, user.id, 'Only the project owner can change it');
    const input = updateProjectSchema.parse(await request.json());
    const [[project]] = await db.batch([
      db.update(projects).set(input).where(eq(projects.id, id)).returning(),
      db.insert(auditLogs).values({ actorUserId: user.id, action: { archived: 'project.archived', active: 'project.restored' }[input.status] || 'project.updated', entityType: 'project', entityId: id, metadata: JSON.stringify({ name: input.name || name }) })
    ]);
    return jsonOk(project);
  } catch (error) { return jsonError(error); }
}
