import { and, eq, isNull } from 'drizzle-orm';
import { attendance, attendanceEvents, employees, officeNetworks } from '../../../../src/db/schema';
import { db } from '../../../../src/db/client';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { getVerifiedClientIp, requireOffice } from '../../../../src/server/integrations/office-network';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { attendanceMutationSchema } from '../../../../src/server/validation/attendance';

export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('attendance.write');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const { location } = attendanceMutationSchema.parse(await request.json().catch(() => ({})));
    const ip = getVerifiedClientIp(request);
    const proof = requireOffice(await db.select().from(officeNetworks).where(eq(officeNetworks.active, true)), ip, location);
    const employee = (await db.select().from(employees).where(eq(employees.userId, actor.id)).limit(1))[0];
    if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; }
    const now = new Date(); const workDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Accra' }).format(now);
    // Only an open shift blocks a check-in: a shift that starts near midnight can share its date with the one before.
    const existing = (await db.select().from(attendance).where(and(eq(attendance.employeeId, employee.id), eq(attendance.workDate, workDate), isNull(attendance.checkOutAt))).limit(1))[0];
    if (existing?.checkInAt) { const error = new Error('You are already checked in. Check out before checking in again'); error.status = 409; throw error; }
    const record = existing ? (await db.update(attendance).set({ checkInAt: now, status: 'present' }).where(eq(attendance.id, existing.id)).returning())[0] : (await db.insert(attendance).values({ employeeId: employee.id, workDate, checkInAt: now, status: 'present' }).returning())[0];
    await db.insert(attendanceEvents).values({ attendanceId: record.id, employeeId: employee.id, eventType: 'check_in', occurredAt: now, verifiedIp: ip, ...proof });
    return jsonOk(record);
  } catch (error) { return jsonError(error); }
}
