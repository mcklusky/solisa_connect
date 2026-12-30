import 'dotenv/config';
import { hash } from 'bcryptjs';
import { db } from './client.js';
import { departments, employeeRoles, employees, permissions, roles, rolePermissions, users } from './schema.js';
import { eq } from 'drizzle-orm';

const email = process.env.SOLIS_ADMIN_EMAIL?.toLowerCase().trim();
const password = process.env.SOLIS_ADMIN_PASSWORD;
const name = process.env.SOLIS_ADMIN_NAME || 'Solis Administrator';
if (!db || !email || !password) throw new Error('Set DATABASE_URL, SOLIS_ADMIN_EMAIL, and SOLIS_ADMIN_PASSWORD before provisioning an administrator.');
if (password.length < 12) throw new Error('SOLIS_ADMIN_PASSWORD must be at least 12 characters.');
const defaultPermissions = ['departments.read', 'departments.manage', 'employees.read', 'employees.manage', 'roles.manage', 'office_networks.manage', 'attendance.write', 'attendance.read', 'announcements.read', 'announcements.manage', 'reports.manage'];
const defaultRoles = ['SUPER_ADMINISTRATOR', 'HR_ADMINISTRATOR', 'IT_ADMINISTRATOR', 'MANAGEMENT', 'DEPARTMENT_MANAGER', 'SUPERVISOR', 'EMPLOYEE', 'NEW_EMPLOYEE'];
await db.transaction(async (tx) => {
  await tx.insert(permissions).values(defaultPermissions.map((code) => ({ code, description: `${code} permission` }))).onConflictDoNothing({ target: permissions.code });
  await tx.insert(roles).values(defaultRoles.map((role) => ({ name: role, description: `${role.replaceAll('_', ' ').toLowerCase()} access role` }))).onConflictDoNothing({ target: roles.name });
  const permissionRows = await tx.select().from(permissions);
  const adminRole = (await tx.select().from(roles).where(eq(roles.name, 'SUPER_ADMINISTRATOR')))[0];
  if (adminRole) await tx.insert(rolePermissions).values(permissionRows.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id }))).onConflictDoNothing();
  await tx.insert(users).values({ email, name, passwordHash: await hash(password, 12) }).onConflictDoNothing({ target: users.email });
  const user = (await tx.select().from(users).where(eq(users.email, email)))[0];
  if (!user) throw new Error('Administrator user could not be provisioned.');
  await tx.insert(employees).values({ userId: user.id, employeeNumber: process.env.SOLIS_ADMIN_EMPLOYEE_NUMBER || 'ADMIN-001', jobTitle: 'System Administrator' }).onConflictDoNothing({ target: employees.userId });
  const employee = (await tx.select().from(employees).where(eq(employees.userId, user.id)))[0];
  if (adminRole && employee) await tx.insert(employeeRoles).values({ employeeId: employee.id, roleId: adminRole.id }).onConflictDoNothing();
});
console.log(`Administrator provisioning completed for ${email}.`);
