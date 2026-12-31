import { asc } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { auditLogs, officeNetworks } from '../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { httpError, jsonError, jsonOk } from '../../../src/server/http';
import { requireUnusedAddress } from '../../../src/server/office-networks';
import { createOfficeNetworkSchema } from '../../../src/server/validation/office-networks';

export async function GET() { try { await requireAuthenticatedPermission('office_networks.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(officeNetworks).orderBy(asc(officeNetworks.name))); } catch (error) { return jsonError(error); } }
export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('office_networks.manage');
    if (!db) throw httpError(503, 'Database is not configured');
    const { name, ipAddress, location } = createOfficeNetworkSchema.parse(await request.json());
    await requireUnusedAddress(ipAddress);
    const [network] = await db.insert(officeNetworks).values({ name, ipAddress, ...location }).returning();
    await db.insert(auditLogs).values({ actorUserId: actor.id, action: 'office_network.created', entityType: 'office_network', entityId: network.id, metadata: JSON.stringify({ name, ipAddress, location }) });
    return jsonOk(network);
  } catch (error) { return jsonError(error); }
}
