import { and, eq, ne } from 'drizzle-orm';
import { db } from '../db/client';
import { officeNetworks } from '../db/schema';
import { httpError } from './http';

// Two entries for one address would keep check-in open after one of them is switched off.
export async function requireUnusedAddress(ipAddress, exceptId) {
  if (!ipAddress) return;
  const [existing] = await db.select().from(officeNetworks).where(and(eq(officeNetworks.ipAddress, ipAddress), exceptId && ne(officeNetworks.id, exceptId))).limit(1);
  if (existing) throw httpError(409, `${existing.name} already uses this address`);
}
