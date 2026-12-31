import { config } from 'dotenv';
import { hash } from 'bcryptjs';
import { employeeRoles, employees, permissions, roles, rolePermissions, users } from './schema.js';
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS } from '../server/auth/authorization.js';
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
await db.insert(permissions).values(PERMISSIONS.map((code) => ({ code, description: `${code} permission` }))).onConflictDoNothing({ target: permissions.code });
await db.insert(roles).values(Object.keys(DEFAULT_ROLE_PERMISSIONS).map((role) => ({ name: role, description: `${role.replaceAll('_', ' ').toLowerCase()} access role` }))).onConflictDoNothing({ target: roles.name });
const permissionRows = await db.select().from(permissions);
const roleRows = await db.select().from(roles);
const adminRole = roleRows.find((role) => role.name === 'SUPER_ADMINISTRATOR');
// Roles that already have permissions are left alone, so re-seeding keeps changes made in the app.
const configured = new Set((await db.select().from(rolePermissions)).map((row) => row.roleId));
await db.insert(rolePermissions).values(roleRows.filter((role) => role === adminRole || !configured.has(role.id)).flatMap((role) => permissionRows.filter(({ code }) => DEFAULT_ROLE_PERMISSIONS[role.name]?.includes(code)).map((permission) => ({ roleId: role.id, permissionId: permission.id })))).onConflictDoNothing();
await db.insert(users).values({ email, name, passwordHash: await hash(password, 12) }).onConflictDoNothing({ target: users.email });
const user = (await db.select().from(users).where(eq(users.email, email)))[0];
if (!user) throw new Error('Administrator user could not be provisioned.');
await db.insert(employees).values({ userId: user.id, employeeNumber: process.env.SOLIS_ADMIN_EMPLOYEE_NUMBER || 'ADMIN-001', jobTitle: 'System Administrator' }).onConflictDoNothing({ target: employees.userId });
const employee = (await db.select().from(employees).where(eq(employees.userId, user.id)))[0];
if (adminRole && employee) await db.insert(employeeRoles).values({ employeeId: employee.id, roleId: adminRole.id }).onConflictDoNothing();
console.log(`Administrator provisioning completed for ${email}.`);
