import { asc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { permissions, rolePermissions, roles } from '../../../src/db/schema';
import { PERMISSIONS } from '../../../src/server/auth/authorization';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';

export async function GET() {
  try {
    await requireAuthenticatedPermission('roles.manage');
    const rows = await db.select().from(roles).orderBy(asc(roles.name));
    const granted = await db.select({ roleId: rolePermissions.roleId, code: permissions.code }).from(rolePermissions).innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId));
    return jsonOk({ permissions: PERMISSIONS, roles: rows.map((role) => ({ ...role, permissions: granted.filter((item) => item.roleId === role.id).map((item) => item.code) })) });
  } catch (error) { return jsonError(error); }
}
