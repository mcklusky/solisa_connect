import { and, desc, eq, gte } from 'drizzle-orm';
import { attendance, attendanceEvents, employees, officeNetworks } from '../../../../src/db/schema';
import { db } from '../../../../src/db/client';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { getVerifiedClientIp, requireOffice } from '../../../../src/server/integrations/office-network';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { attendanceMutationSchema } from '../../../../src/server/validation/attendance';

// Found by time, not calendar date, because a night shift ends the day after it starts.
// The limit keeps a forgotten check-out from being closed days later as one long shift.
const MAX_SHIFT_HOURS = 24;

export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('attendance.write');
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const { location } = attendanceMutationSchema.parse(await request.json().catch(() => ({})));
    const ip = getVerifiedClientIp(request);
    const proof = requireOffice(await db.select().from(officeNetworks).where(eq(officeNetworks.active, true)), ip, location);
    const employee = (await db.select().from(employees).where(eq(employees.userId, actor.id)).limit(1))[0];
    if (!employee) { const error = new Error('Employee profile not found'); error.status = 404; throw error; }
    const now = new Date(); const earliestStart = new Date(now.getTime() - MAX_SHIFT_HOURS * 60 * 60 * 1000);
    const record = (await db.select().from(attendance).where(and(eq(attendance.employeeId, employee.id), gte(attendance.checkInAt, earliestStart))).orderBy(desc(attendance.checkInAt)).limit(1))[0];
    if (!record) { const error = new Error(`No check-in found in the last ${MAX_SHIFT_HOURS} hours`); error.status = 409; throw error; }
    if (record.checkOutAt) { const error = new Error('Already checked out of your latest shift'); error.status = 409; throw error; }
    const updated = (await db.update(attendance).set({ checkOutAt: now }).where(eq(attendance.id, record.id)).returning())[0];
    await db.insert(attendanceEvents).values({ attendanceId: record.id, employeeId: employee.id, eventType: 'check_out', occurredAt: now, verifiedIp: ip, ...proof });
    return jsonOk(updated);
  } catch (error) { return jsonError(error); }
}
