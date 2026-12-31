import { config } from 'dotenv';
import { hash } from 'bcryptjs';
import { departments, employeeRoles, employees, permissions, roles, rolePermissions, users } from './schema.js';
import { eq } from 'drizzle-orm';

config({ path: '.env.local' });
config();
// client.js reads DATABASE_URL when it loads, so import it after the env files.
const { db } = await import('./client.js');

const email = process.env.SOLIS_ADMIN_EMAIL?.toLowerCase().trim();
const password = process.env.SOLIS_ADMIN_PASSWORD;
const name = process.env.SOLIS_ADMIN_NAME || 'Solis Administrator';
if (!db || !email || !password) throw new Error('Set DATABASE_URL, SOLIS_ADMIN_EMAIL, and SOLIS_ADMIN_PASSWORD before provisioning an administrator.');
if (password.length < 12) throw new Error('SOLIS_ADMIN_PASSWORD must be at least 12 characters.');
const defaultPermissions = ['departments.read', 'departments.manage', 'employees.read', 'employees.manage', 'roles.manage', 'office_networks.manage', 'attendance.write', 'attendance.read', 'announcements.read', 'announcements.manage', 'reports.manage'];
const defaultRoles = ['SUPER_ADMINISTRATOR', 'HR_ADMINISTRATOR', 'IT_ADMINISTRATOR', 'MANAGEMENT', 'DEPARTMENT_MANAGER', 'SUPERVISOR', 'EMPLOYEE', 'NEW_EMPLOYEE'];
await db.insert(permissions).values(defaultPermissions.map((code) => ({ code, description: `${code} permission` }))).onConflictDoNothing({ target: permissions.code });
await db.insert(roles).values(defaultRoles.map((role) => ({ name: role, description: `${role.replaceAll('_', ' ').toLowerCase()} access role` }))).onConflictDoNothing({ target: roles.name });
const permissionRows = await db.select().from(permissions);
const adminRole = (await db.select().from(roles).where(eq(roles.name, 'SUPER_ADMINISTRATOR')))[0];
if (adminRole) await db.insert(rolePermissions).values(permissionRows.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id }))).onConflictDoNothing();
await db.insert(users).values({ email, name, passwordHash: await hash(password, 12) }).onConflictDoNothing({ target: users.email });
const user = (await db.select().from(users).where(eq(users.email, email)))[0];
if (!user) throw new Error('Administrator user could not be provisioned.');
await db.insert(employees).values({ userId: user.id, employeeNumber: process.env.SOLIS_ADMIN_EMPLOYEE_NUMBER || 'ADMIN-001', jobTitle: 'System Administrator' }).onConflictDoNothing({ target: employees.userId });
const employee = (await db.select().from(employees).where(eq(employees.userId, user.id)))[0];
if (adminRole && employee) await db.insert(employeeRoles).values({ employeeId: employee.id, roleId: adminRole.id }).onConflictDoNothing();
console.log(`Administrator provisioning completed for ${email}.`);
