import { and, eq, inArray, or } from 'drizzle-orm';
import { db } from '../../db/client';
import { announcements, employeeRoles, employees, permissions, rolePermissions, roles, users } from '../../db/schema';

// Includes the password hash, so never return the result from a route.
export async function findAccount(where) {
  const rows = await db.select({ user: users, employeeId: employees.id, role: roles.name, permission: permissions.code }).from(users).leftJoin(employees, eq(employees.userId, users.id)).leftJoin(employeeRoles, eq(employeeRoles.employeeId, employees.id)).leftJoin(roles, eq(roles.id, employeeRoles.roleId)).leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id)).leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId)).where(where);
  if (!rows.length) return null;
  const unique = (key) => [...new Set(rows.map((row) => row[key]).filter(Boolean))];
  return { ...rows[0].user, employeeId: rows[0].employeeId, roles: unique('role'), permissions: unique('permission') };
}

const AUDIENCE_ROLES = { hr: 'HR_ADMINISTRATOR', management: 'MANAGEMENT' };
export function announcementVisibleTo(actor) {
  if (actor.roles.includes('SUPER_ADMINISTRATOR')) return undefined;
  const audiences = Object.keys(AUDIENCE_ROLES).filter((audience) => actor.roles.includes(AUDIENCE_ROLES[audience]));
  // shortcut: announcements store no department, so only the author and super administrators see 'department' ones; add a department column to target them.
  return or(inArray(announcements.audience, ['company', ...audiences]), eq(announcements.authorUserId, actor.id));
}

// The same rule from the other side: the active people an announcement for this audience reaches.
export function announcementRecipients(audience) {
  const reachesRole = audience === 'company' ? undefined : inArray(roles.name, [AUDIENCE_ROLES[audience], 'SUPER_ADMINISTRATOR'].filter(Boolean));
  return db.selectDistinct({ id: users.id }).from(users).innerJoin(employees, eq(employees.userId, users.id)).innerJoin(employeeRoles, eq(employeeRoles.employeeId, employees.id)).innerJoin(roles, eq(roles.id, employeeRoles.roleId)).where(and(eq(users.active, true), reachesRole));
}
