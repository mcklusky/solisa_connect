import { and, desc, eq, or } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { employees, notifications, shiftSwaps, users } from '../../../src/db/schema';
import { requirePermission } from '../../../src/server/auth/authorization';
import { requireSession } from '../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../src/server/http';
import { requireFreeShifts, shiftText } from '../../../src/server/shift-swaps';
import { createShiftSwapSchema } from '../../../src/server/validation/shift-swaps';

// Only the two people in a swap can see it. Each sees it from their own side.
export async function GET() {
  try {
    const { user: { employeeId } } = await requireSession();
    if (!employeeId) throw httpError(404, 'Employee profile not found');
    const other = or(and(eq(shiftSwaps.requesterId, employeeId), eq(employees.id, shiftSwaps.colleagueId)), and(eq(shiftSwaps.colleagueId, employeeId), eq(employees.id, shiftSwaps.requesterId)));
    const swaps = await db.select({ swap: shiftSwaps, name: users.name, jobTitle: employees.jobTitle }).from(shiftSwaps).innerJoin(employees, other).innerJoin(users, eq(users.id, employees.userId)).orderBy(desc(shiftSwaps.createdAt)).limit(100);
    return jsonOk(swaps.map(({ swap: { id, status, note, requesterId, requesterShiftAt, colleagueShiftAt, createdAt }, name, jobTitle }) => {
      const sent = requesterId === employeeId;
      return { id, status, note, createdAt, sent, name, jobTitle, myShiftAt: sent ? requesterShiftAt : colleagueShiftAt, theirShiftAt: sent ? colleagueShiftAt : requesterShiftAt };
    }));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    requirePermission(user, 'employees.read');
    if (!user.employeeId) throw httpError(404, 'Employee profile not found');
    const { colleagueId, myShiftAt, theirShiftAt, note } = createShiftSwapSchema.parse(await request.json());
    if (colleagueId === user.employeeId) throw httpError(400, 'Choose a colleague to swap with, not yourself');
    const [colleague] = await db.select({ userId: users.id }).from(employees).innerJoin(users, eq(users.id, employees.userId)).where(and(eq(employees.id, colleagueId), eq(users.active, true))).limit(1);
    if (!colleague) throw httpError(400, 'This person is not an active employee');
    await requireFreeShifts('You', user.employeeId, myShiftAt, theirShiftAt);
    const id = crypto.randomUUID();
    await db.batch([
      db.insert(shiftSwaps).values({ id, requesterId: user.employeeId, colleagueId, requesterShiftAt: myShiftAt, colleagueShiftAt: theirShiftAt, note }),
      db.insert(notifications).values({ userId: colleague.userId, type: 'shift_swap', title: `${user.name} asks to swap shifts`, body: `Your shift on ${shiftText(theirShiftAt)} for theirs on ${shiftText(myShiftAt)}.`, href: '/swaps' })
    ]).catch((error) => { throw error.code === '23505' ? httpError(409, 'You already asked someone to take this shift. Withdraw that request first') : error; });
    return jsonOk({ id });
  } catch (error) { return jsonError(error); }
}
