import { asc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { auditLogs, officeNetworks } from '../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createOfficeNetworkSchema } from '../../../src/server/validation/office-networks';

export async function GET() { try { await requireAuthenticatedPermission('office_networks.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(officeNetworks).orderBy(asc(officeNetworks.name))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const actor = await requireAuthenticatedPermission('office_networks.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createOfficeNetworkSchema.parse(await request.json()); const [network] = await db.insert(officeNetworks).values(input).returning(); await db.insert(auditLogs).values({ actorUserId: actor.id, action: 'office_network.created', entityType: 'office_network', entityId: network.id, metadata: JSON.stringify({ name: network.name, ipAddress: network.ipAddress }) }); return jsonOk(network); } catch (error) { return jsonError(error); } }
