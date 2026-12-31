import { and, eq, lt, or, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { loginAttempts, officeNetworks } from '../../db/schema';
import { isAuthorizedOfficeIp } from '../integrations/office-network';

const WINDOW_MS = 15 * 60 * 1000;
// Failed attempts allowed per window: one address guessing one account, many addresses guessing one account,
// and one address trying many accounts.
const LIMITS = { emailAndIp: 5, email: 30, ip: 100 };

// The attempt is stored before the password is checked, so parallel guesses all see each other.
// shortcut: every IPv6 address counts separately, so only the per-email limit slows someone rotating them; group by /64 if that appears in practice.
export async function reserveLoginAttempt(email, ip) {
  const now = new Date();
  const id = crypto.randomUUID();
  await db.batch([
    db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(now.getTime() - WINDOW_MS))),
    db.insert(loginAttempts).values({ id, email, ip, createdAt: now })
  ]);
  const sameEmail = eq(loginAttempts.email, email);
  const sameIp = eq(loginAttempts.ip, ip);
  const total = (condition) => sql`count(*) filter (where ${condition})`.mapWith(Number);
  const [attempts] = await db.select({ emailAndIp: total(and(sameEmail, sameIp)), email: total(sameEmail), ip: total(sameIp) }).from(loginAttempts).where(or(sameEmail, sameIp));
  const allowed = attempts.emailAndIp <= LIMITS.emailAndIp && attempts.email <= LIMITS.email
    // Staff share the office address, so one person there must not be able to lock everyone out.
    && (!ip || attempts.ip <= LIMITS.ip || isAuthorizedOfficeIp(ip, await db.select().from(officeNetworks)));
  // Refused attempts are not kept, so hammering a blocked account cannot extend the block.
  if (!allowed) await db.delete(loginAttempts).where(eq(loginAttempts.id, id));
  return allowed;
}

export function clearLoginAttempts(email, ip) { return db.delete(loginAttempts).where(and(eq(loginAttempts.email, email), eq(loginAttempts.ip, ip))); }
