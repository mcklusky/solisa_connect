import { requireSession } from './session';
import { requirePermission } from './authorization';

export async function requireAuthenticatedPermission(permission) {
  const session = await requireSession();
  const actor = session.user;
  requirePermission(actor, permission);
  return actor;
}
