import { and, eq, or } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { employees, notifications, shiftSwaps, users } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { requireFreeShifts, shiftText } from '../../../../src/server/shift-swaps';
import { answerShiftSwapSchema } from '../../../../src/server/validation/shift-swaps';

const NEWS = { accepted: 'accepted your shift swap', declined: 'declined your shift swap', withdrawn: 'withdrew a shift swap request' };

// The colleague accepts or declines; the person who asked can only withdraw. All three are final.
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const { user } = await requireSession();
    if (!user.employeeId) throw httpError(404, 'Employee profile not found');
    const { status } = answerShiftSwapSchema.parse(await request.json());
    const [swap] = await db.select().from(shiftSwaps).where(and(eq(shiftSwaps.id, id), or(eq(shiftSwaps.requesterId, user.employeeId), eq(shiftSwaps.colleagueId, user.employeeId)))).limit(1);
    if (!swap) throw httpError(404, 'Shift swap not found');
    const { requesterId, colleagueId, requesterShiftAt, colleagueShiftAt } = swap;
    const asked = colleagueId === user.employeeId;
    if (asked === (status === 'withdrawn')) throw httpError(403, asked ? 'Only the person who asked can withdraw this request' : 'Only the colleague you asked can answer');
    const closed = httpError(409, 'This request was already answered or withdrawn');
    if (swap.status !== 'pending') throw closed;
    const [other] = await db.select({ userId: users.id, name: users.name, active: users.active }).from(employees).innerJoin(users, eq(users.id, employees.userId)).where(eq(employees.id, asked ? requesterId : colleagueId));
    if (status === 'accepted') {
      if (!other.active) throw httpError(409, `${other.name} no longer has an active account`);
      if (Math.min(requesterShiftAt, colleagueShiftAt) <= Date.now()) throw httpError(409, 'One of these shifts has already started');
      await requireFreeShifts('You', colleagueId, colleagueShiftAt, requesterShiftAt);
      await requireFreeShifts(other.name, requesterId, requesterShiftAt, colleagueShiftAt);
    }
    // Checked again here, so two answers sent together cannot both count.
    const [updated] = await db.update(shiftSwaps).set({ status, answeredAt: new Date() }).where(and(eq(shiftSwaps.id, id), eq(shiftSwaps.status, 'pending'))).returning({ id: shiftSwaps.id, status: shiftSwaps.status });
    if (!updated) throw closed;
    const [theirs, yours] = asked ? [colleagueShiftAt, requesterShiftAt] : [requesterShiftAt, colleagueShiftAt];
    await db.insert(notifications).values({ userId: other.userId, type: 'shift_swap', title: `${user.name} ${NEWS[status]}`, body: status === 'accepted' ? `You now work ${shiftText(theirs)}. They work ${shiftText(yours)}.` : `You keep your shift on ${shiftText(yours)}.`, href: '/swaps' });
    return jsonOk(updated);
  } catch (error) { return jsonError(error); }
}
