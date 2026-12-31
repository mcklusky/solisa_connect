import { eq, inArray } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, permissions, rolePermissions, roles } from '../../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { updateRoleSchema } from '../../../../src/server/validation/roles';

export async function PUT(request, { params }) {
  try {
    const actor = await requireAuthenticatedPermission('roles.manage');
    const { id } = await params;
    const input = updateRoleSchema.parse(await request.json());
    const [role] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);
    if (!role) throw httpError(404, 'Role not found');
    if (role.name === 'SUPER_ADMINISTRATOR') throw httpError(409, 'Super administrators always have every permission');
    const granted = await db.select({ permissionId: permissions.id }).from(permissions).where(inArray(permissions.code, input.permissions));
    const changes = [
      db.delete(rolePermissions).where(eq(rolePermissions.roleId, id)),
      db.insert(auditLogs).values({ actorUserId: actor.id, action: 'role.permissions_changed', entityType: 'role', entityId: id, metadata: JSON.stringify({ role: role.name, permissions: input.permissions }) })
    ];
    if (granted.length) changes.push(db.insert(rolePermissions).values(granted.map(({ permissionId }) => ({ roleId: id, permissionId }))));
    await db.batch(changes);
    return jsonOk({ id, permissions: input.permissions });
  } catch (error) { return jsonError(error); }
}
