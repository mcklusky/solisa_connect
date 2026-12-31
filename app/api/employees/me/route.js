import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { departments, employees, users } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function GET() { try { const session = await requireSession({ allowPasswordChange: true }); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const result = await db.select({ employee: employees, user: users, department: departments }).from(employees).innerJoin(users, eq(users.id, employees.userId)).leftJoin(departments, eq(departments.id, employees.departmentId)).where(eq(employees.userId, session.user.id)).limit(1); const profile = result[0]; if (!profile) { const error = new Error('Employee profile not found'); error.status = 404; throw error; } return jsonOk({ employeeNumber: profile.employee.employeeNumber, name: profile.user.name, email: profile.user.email, image: profile.user.image, jobTitle: profile.employee.jobTitle, employmentStatus: profile.employee.employmentStatus, department: profile.department?.name || null, joinedAt: profile.employee.joinedAt, permissions: session.user.permissions, mustChangePassword: session.user.mustChangePassword }); } catch (error) { return jsonError(error); } }
