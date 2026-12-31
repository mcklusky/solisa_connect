import { and, eq, or, sql } from 'drizzle-orm';
import { shortDate, time } from '../components/format';
import { db } from '../db/client';
import { shiftSwaps } from '../db/schema';
import { httpError } from './http';

export const shiftText = (start) => `${shortDate(start)}, ${time(start)}`;

// Refuses a swap that would leave a shift with nobody, or give someone two at once, going by the swaps already agreed.
// Swapping back is allowed, so what counts is the difference between taken and given.
// shortcut: two swaps accepted in the same instant could both pass; use a transaction if that ever happens.
export async function requireFreeShifts(who, employeeId, giveAt, takeAt) {
  const { requesterId, colleagueId, requesterShiftAt, colleagueShiftAt } = shiftSwaps;
  const count = (condition) => sql`count(*) filter (where ${condition})`.mapWith(Number);
  const balance = async (start) => {
    const given = or(and(eq(requesterId, employeeId), eq(requesterShiftAt, start)), and(eq(colleagueId, employeeId), eq(colleagueShiftAt, start)));
    const taken = or(and(eq(requesterId, employeeId), eq(colleagueShiftAt, start)), and(eq(colleagueId, employeeId), eq(requesterShiftAt, start)));
    const [total] = await db.select({ given: count(given), taken: count(taken) }).from(shiftSwaps).where(eq(shiftSwaps.status, 'accepted'));
    return total.taken - total.given;
  };
  if (await balance(giveAt) < 0) throw httpError(409, `${who} already swapped the shift on ${shiftText(giveAt)} with someone else`);
  if (await balance(takeAt) > 0) throw httpError(409, `${who} already took a shift on ${shiftText(takeAt)} in another swap`);
}
