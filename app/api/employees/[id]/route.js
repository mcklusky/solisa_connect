import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, employeeRoles, employees, users } from '../../../../src/db/schema';
import { findAccount } from '../../../../src/server/auth/account';
import { requirePermission } from '../../../../src/server/auth/authorization';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { findRoleIds, toDate } from '../../../../src/server/employees';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { updateEmployeeSchema } from '../../../../src/server/validation/employees';

export async function PATCH(request, { params }) {
  try {
    const actor = await requireAuthenticatedPermission('employees.manage');
    const { id } = await params;
    const input = updateEmployeeSchema.parse(await request.json());
    const { name, email, active, roles: roleNames, joinedAt, ...profile } = input;
    const target = await findAccount(eq(employees.id, id));
    if (!target) throw httpError(404, 'Employee not found');
    // Only someone who controls roles may change roles, or touch an account that does.
    if (roleNames || target.permissions.includes('roles.manage')) requirePermission(actor, 'roles.manage');
    // Also guarantees at least one administrator always remains.
    if (target.id === actor.id && (roleNames || active === false)) throw httpError(409, 'Ask another administrator to change your own roles or deactivate your account');

    const updatedAt = new Date();
    const changes = [
      db.update(users).set({ name, email, active, updatedAt }).where(eq(users.id, target.id)),
      db.update(employees).set({ ...profile, joinedAt: toDate(joinedAt), employmentStatus: active === undefined ? undefined : active ? 'active' : 'inactive', updatedAt }).where(eq(employees.id, id)),
      db.insert(auditLogs).values({ actorUserId: actor.id, action: 'employee.updated', entityType: 'employee', entityId: id, metadata: JSON.stringify({ fields: Object.keys(input), active, roles: roleNames, previousRoles: roleNames && target.roles }) })
    ];
    if (roleNames) {
      const roleIds = await findRoleIds(roleNames);
      changes.push(db.delete(employeeRoles).where(eq(employeeRoles.employeeId, id)), db.insert(employeeRoles).values(roleIds.map((roleId) => ({ employeeId: id, roleId }))));
    }
    await db.batch(changes);
    return jsonOk({ id });
  } catch (error) { return jsonError(error); }
}
