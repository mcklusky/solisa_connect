import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '../db/client';
import { employees, roles, users } from '../db/schema';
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

// The accounts behind these employee records; refuses the whole list if anyone in it is unknown or has left.
export async function findActiveUserIds(employeeIds) {
  const people = await db.select({ id: users.id }).from(employees).innerJoin(users, eq(users.id, employees.userId)).where(and(inArray(employees.id, employeeIds), eq(users.active, true)));
  if (people.length !== new Set(employeeIds).size) throw httpError(400, 'Some of these people are not active employees');
  return people.map(({ id }) => id);
}

export const toDate = (value) => value && new Date(value);
