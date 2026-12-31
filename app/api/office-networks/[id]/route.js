import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, officeNetworks } from '../../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { requireUnusedAddress } from '../../../../src/server/office-networks';
import { createOfficeNetworkSchema } from '../../../../src/server/validation/office-networks';

// Replaces everything about a branch except whether it is on, so a location or address left out is removed.
export async function PUT(request, { params }) {
  try {
    const actor = await requireAuthenticatedPermission('office_networks.manage');
    if (!db) throw httpError(503, 'Database is not configured');
    const { id } = await params;
    const { name, ipAddress, location } = createOfficeNetworkSchema.parse(await request.json());
    await requireUnusedAddress(ipAddress, id);
    const [network] = await db.update(officeNetworks).set({ name, ipAddress: ipAddress ?? null, ...(location ?? { latitude: null, longitude: null, radiusMetres: null }) }).where(eq(officeNetworks.id, id)).returning();
    if (!network) throw httpError(404, 'Branch not found');
    await db.insert(auditLogs).values({ actorUserId: actor.id, action: 'office_network.updated', entityType: 'office_network', entityId: id, metadata: JSON.stringify({ name, ipAddress, location }) });
    return jsonOk(network);
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request, { params }) { try { const { id } = await params; const actor = await requireAuthenticatedPermission('office_networks.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const body = await request.json(); if (typeof body.active !== 'boolean') { const error = new Error('active must be boolean'); error.status = 400; throw error; } const [network] = await db.update(officeNetworks).set({ active: body.active }).where(eq(officeNetworks.id, id)).returning(); if (!network) { const error = new Error('Branch not found'); error.status = 404; throw error; } await db.insert(auditLogs).values({ actorUserId: actor.id, action: 'office_network.status_changed', entityType: 'office_network', entityId: network.id, metadata: JSON.stringify({ active: network.active }) }); return jsonOk(network); } catch (error) { return jsonError(error); } }
