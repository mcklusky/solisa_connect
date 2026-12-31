import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { db } from './db/client';
import { users, employees, employeeRoles, roles, rolePermissions, permissions } from './db/schema';

export const authOptions = {
  providers: [Credentials({ name: 'Company account', credentials: { email: { label: 'Email', type: 'email' }, password: { label: 'Password', type: 'password' } }, async authorize(credentials) {
    if (!db || typeof credentials?.email !== 'string' || typeof credentials?.password !== 'string') return null;
    const result = await db.select({ user: users, employee: employees, role: roles, permission: permissions }).from(users).leftJoin(employees, eq(employees.userId, users.id)).leftJoin(employeeRoles, eq(employeeRoles.employeeId, employees.id)).leftJoin(roles, eq(roles.id, employeeRoles.roleId)).leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id)).leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId)).where(eq(users.email, credentials.email.toLowerCase().trim()));
    const record = result[0];
    if (!record?.user.active || !record.user.passwordHash || !(await compare(credentials.password, record.user.passwordHash))) return null;
    return { id: record.user.id, name: record.user.name, email: record.user.email, employeeId: record.employee?.id || null, roles: [...new Set(result.map((row) => row.role?.name).filter(Boolean))], permissions: [...new Set(result.map((row) => row.permission?.code).filter(Boolean))] };
  } })],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  callbacks: { async jwt({ token, user }) { if (user) { token.employeeId = user.employeeId; token.roles = user.roles; token.permissions = user.permissions; } return token; }, async session({ session, token }) { if (session.user) { session.user.id = token.sub; session.user.employeeId = token.employeeId; session.user.roles = token.roles || []; session.user.permissions = token.permissions || []; } return session; } }
};
export default NextAuth(authOptions);
