import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { auditLogs, employees, notifications, projectMembers, users } from '../../../../../src/db/schema';
import { requirePermission } from '../../../../../src/server/auth/authorization';
import { requireSession } from '../../../../../src/server/auth/session';
import { findActiveUserIds } from '../../../../../src/server/employees';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { requireProject, requireProjectOwner } from '../../../../../src/server/tasks';
import { addMembersSchema } from '../../../../../src/server/validation/channels';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const { ownerId } = await requireProject(id, user.id);
    const members = await db.select({ userId: users.id, employeeId: employees.id, name: users.name, jobTitle: employees.jobTitle }).from(projectMembers).innerJoin(users, eq(users.id, projectMembers.userId)).leftJoin(employees, eq(employees.userId, users.id)).where(and(eq(projectMembers.projectId, id), eq(users.active, true))).orderBy(asc(users.name));
    return jsonOk(members.map((member) => ({ ...member, role: member.userId === ownerId ? 'admin' : 'member' })));
  } catch (error) { return jsonError(error); }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    const project = await requireProjectOwner(id, user.id, 'Only the project owner can add people');
    requirePermission(user, 'employees.read');
    const { employeeIds } = addMembersSchema.parse(await request.json());
    const userIds = await findActiveUserIds(employeeIds);
    const added = await db.insert(projectMembers).values(userIds.map((userId) => ({ projectId: id, userId }))).onConflictDoNothing().returning();
    if (added.length) await db.batch([
      db.insert(notifications).values(added.map(({ userId }) => ({ userId, type: 'project', title: `Added to ${project.name}`, body: `${user.name} added you to this project.`, href: `/projects/${id}` }))),
      db.insert(auditLogs).values({ actorUserId: user.id, action: 'project.members_added', entityType: 'project', entityId: id, metadata: JSON.stringify({ name: project.name, added: added.length }) })
    ]);
    return jsonOk({ added: added.length });
  } catch (error) { return jsonError(error); }
}
