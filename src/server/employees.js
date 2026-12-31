import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import { inArray } from 'drizzle-orm';
import { db } from '../db/client';
import { roles } from '../db/schema';
import { httpError } from './http';

// Shown once to the administrator; the employee must replace it at first sign-in.
export async function createTemporaryPassword() {
  const temporaryPassword = randomBytes(12).toString('base64url');
  return { temporaryPassword, passwordHash: await hash(temporaryPassword, 12) };
}

export async function findRoleIds(names) {
  const wanted = [...new Set(names)];
  const found = await db.select({ id: roles.id }).from(roles).where(inArray(roles.name, wanted));
  if (found.length !== wanted.length) throw httpError(400, 'roles: Unknown role');
  return found.map((role) => role.id);
}

export const toDate = (value) => value && new Date(value);
