import { desc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { employees, leaveRequests } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createLeaveRequestSchema } from '../../../src/server/validation/leave';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const employee = (await db.select().from(employees).where(eq(employees.userId, session.user.id)).limit(1))[0]; if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; } return jsonOk(await db.select().from(leaveRequests).where(eq(leaveRequests.employeeId, employee.id)).orderBy(desc(leaveRequests.createdAt))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const employee = (await db.select().from(employees).where(eq(employees.userId, session.user.id)).limit(1))[0]; if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; } const input = createLeaveRequestSchema.parse(await request.json()); const [requestRecord] = await db.insert(leaveRequests).values({ ...input, employeeId: employee.id }).returning(); return jsonOk(requestRecord); } catch (error) { return jsonError(error); } }
