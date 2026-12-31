import { getServerSession } from 'next-auth';
import { eq } from 'drizzle-orm';
import { authOptions } from '../../auth';
import { db } from '../../db/client';
import { users } from '../../db/schema';
import { httpError } from '../http';
import { findAccount } from './account';

// The token only says who is signed in. Status, roles and permissions are read from the
// database on every request, so deactivating someone or changing a role applies at once.
export async function requireSession({ allowPasswordChange = false } = {}) {
  const session = await getServerSession(authOptions);
  if (!session) throw httpError(401, 'Authentication required');
  if (!db) throw httpError(503, 'Database is not configured');
  const account = await findAccount(eq(users.id, session.user.id));
  if (!account?.active) throw httpError(401, 'Authentication required');
  if (account.mustChangePassword && !allowPasswordChange) throw httpError(403, 'Choose a new password before continuing', 'PASSWORD_CHANGE_REQUIRED');
  const { id, name, email, employeeId, roles, permissions, mustChangePassword } = account;
  return { ...session, user: { id, name, email, employeeId, roles, permissions, mustChangePassword } };
}
