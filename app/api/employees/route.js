import { asc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { auditLogs, departments, employeeRoles, employees, roles, users } from '../../../src/db/schema';
import { jsonError, jsonOk } from '../../../src/server/http';
import { hasPermission, requirePermission } from '../../../src/server/auth/authorization';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { createTemporaryPassword, findRoleIds, toDate } from '../../../src/server/employees';
import { createEmployeeSchema } from '../../../src/server/validation/employees';

export async function GET() {
  try {
    const actor = await requireAuthenticatedPermission('employees.read');
    const canManage = hasPermission(actor, 'employees.manage');
    const people = await db.select({ id: employees.id, name: users.name, email: users.email, active: users.active, employeeNumber: employees.employeeNumber, jobTitle: employees.jobTitle, departmentId: employees.departmentId, department: departments.name, employmentStatus: employees.employmentStatus, joinedAt: employees.joinedAt }).from(employees).innerJoin(users, eq(users.id, employees.userId)).leftJoin(departments, eq(departments.id, employees.departmentId)).where(canManage ? undefined : eq(users.active, true)).orderBy(asc(users.name));
    if (!canManage) return jsonOk(people);
    const assignments = await db.select({ employeeId: employeeRoles.employeeId, role: roles.name }).from(employeeRoles).innerJoin(roles, eq(roles.id, employeeRoles.roleId));
    return jsonOk(people.map((person) => ({ ...person, roles: assignments.filter((item) => item.employeeId === person.id).map((item) => item.role) })));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('employees.manage');
    const { name, email, roles: roleNames, joinedAt, ...profile } = createEmployeeSchema.parse(await request.json());
    if (roleNames) requirePermission(actor, 'roles.manage');
    const assigned = roleNames || ['EMPLOYEE'];
    const roleIds = await findRoleIds(assigned);
    const { temporaryPassword, passwordHash } = await createTemporaryPassword();
    const userId = crypto.randomUUID();
    const id = crypto.randomUUID();
    await db.batch([
      db.insert(users).values({ id: userId, name, email, passwordHash, mustChangePassword: true }),
      db.insert(employees).values({ ...profile, id, userId, joinedAt: toDate(joinedAt) }),
      db.insert(employeeRoles).values(roleIds.map((roleId) => ({ employeeId: id, roleId }))),
      db.insert(auditLogs).values({ actorUserId: actor.id, action: 'employee.created', entityType: 'employee', entityId: id, metadata: JSON.stringify({ roles: assigned }) })
    ]);
    return jsonOk({ id, temporaryPassword });
  } catch (error) { return jsonError(error); }
}
