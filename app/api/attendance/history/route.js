import { desc, eq } from 'drizzle-orm';
import { attendance, employees } from '../../../../src/db/schema';
import { db } from '../../../../src/db/client';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function GET() {
  try {
    const actor = await requireAuthenticatedPermission('attendance.read');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const employee = (await db.select().from(employees).where(eq(employees.userId, actor.id)).limit(1))[0];
    if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; }
    return jsonOk(await db.select().from(attendance).where(eq(attendance.employeeId, employee.id)).orderBy(desc(attendance.workDate), desc(attendance.checkInAt)).limit(60));
  } catch (error) { return jsonError(error); }
}
