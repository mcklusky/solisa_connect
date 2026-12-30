import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth';

export async function getCurrentActor() {
  // Auth.js is the single server entry point for session resolution.
  return getServerSession(authOptions);
}

export async function requireSession() {
  const actor = await getCurrentActor();
  if (!actor) { const error = new Error('Authentication required'); error.status = 401; throw error; }
  return actor;
}
