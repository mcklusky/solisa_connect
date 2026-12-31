import { compare, hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { auditLogs, users } from '../../../../../src/db/schema';
import { findAccount } from '../../../../../src/server/auth/account';
import { requireSession } from '../../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../../src/server/http';
import { changePasswordSchema } from '../../../../../src/server/validation/employees';

export async function POST(request) {
  try {
    const { user } = await requireSession({ allowPasswordChange: true });
    const { currentPassword, newPassword } = changePasswordSchema.parse(await request.json());
    const { passwordHash } = await findAccount(eq(users.id, user.id));
    if (!passwordHash || !(await compare(currentPassword, passwordHash))) throw httpError(400, 'Current password is incorrect');
    await db.batch([
      db.update(users).set({ passwordHash: await hash(newPassword, 12), mustChangePassword: false, updatedAt: new Date() }).where(eq(users.id, user.id)),
      db.insert(auditLogs).values({ actorUserId: user.id, action: 'account.password_changed', entityType: 'user', entityId: user.id })
    ]);
    return jsonOk({ changed: true });
  } catch (error) { return jsonError(error); }
}
