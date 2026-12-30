import { and, eq } from 'drizzle-orm';
import { attendance, attendanceEvents, employees, officeNetworks } from '../../../../src/db/schema';
import { db } from '../../../../src/db/client';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { getVerifiedClientIp, isAuthorizedOfficeIp } from '../../../../src/server/integrations/office-network';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('attendance.write');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const ip = getVerifiedClientIp(request);
    const networks = await db.select().from(officeNetworks).where(eq(officeNetworks.active, true));
    if (!isAuthorizedOfficeIp(ip, networks)) { const error = new Error('Attendance is only available from an authorized office network'); error.status = 403; throw error; }
    const employee = (await db.select().from(employees).where(eq(employees.userId, actor.id)).limit(1))[0];
    if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; }
    const now = new Date(); const workDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Accra' }).format(now);
    const record = (await db.select().from(attendance).where(and(eq(attendance.employeeId, employee.id), eq(attendance.workDate, workDate))).limit(1))[0];
    if (!record?.checkInAt) { const error = new Error('No check-in found for today'); error.status = 409; throw error; }
    if (record.checkOutAt) { const error = new Error('Already checked out for today'); error.status = 409; throw error; }
    const updated = (await db.update(attendance).set({ checkOutAt: now }).where(eq(attendance.id, record.id)).returning())[0];
    await db.insert(attendanceEvents).values({ attendanceId: record.id, employeeId: employee.id, eventType: 'check_out', occurredAt: now, verifiedIp: ip });
    return jsonOk(updated);
  } catch (error) { return jsonError(error); }
}
