import { eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { auditLogs, employees, loginAttempts, users } from '../../../../../src/db/schema';
import { findAccount } from '../../../../../src/server/auth/account';
import { requireAuthenticatedPermission } from '../../../../../src/server/auth/guards';
import { createTemporaryPassword } from '../../../../../src/server/employees';
import { httpError, jsonError, jsonOk } from '../../../../../src/server/http';

export async function POST(request, { params }) {
  try {
    const actor = await requireAuthenticatedPermission('employees.manage');
    const { id } = await params;
    const target = await findAccount(eq(employees.id, id));
    if (!target) throw httpError(404, 'Employee not found');
    if (target.id === actor.id) throw httpError(409, 'Change your own password from your profile');
    // Whoever resets a password can sign in with it, so they must not gain access they lack.
    if (target.permissions.some((permission) => !actor.permissions.includes(permission))) throw httpError(403, 'This employee has access that you do not; ask a super administrator');
    const { temporaryPassword, passwordHash } = await createTemporaryPassword();
    await db.batch([
      db.update(users).set({ passwordHash, mustChangePassword: true, updatedAt: new Date() }).where(eq(users.id, target.id)),
      db.delete(loginAttempts).where(eq(loginAttempts.email, target.email)), // so the new password works straight away
      db.insert(auditLogs).values({ actorUserId: actor.id, action: 'employee.password_reset', entityType: 'employee', entityId: id })
    ]);
    return jsonOk({ id, temporaryPassword });
  } catch (error) { return jsonError(error); }
}
