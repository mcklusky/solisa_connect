import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { auditLogs, officeNetworks } from '../../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function PATCH(request, { params }) { try { const { id } = await params; const actor = await requireAuthenticatedPermission('office_networks.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const body = await request.json(); if (typeof body.active !== 'boolean') { const error = new Error('active must be boolean'); error.status = 400; throw error; } const [network] = await db.update(officeNetworks).set({ active: body.active }).where(eq(officeNetworks.id, id)).returning(); if (!network) { const error = new Error('Office network not found'); error.status = 404; throw error; } await db.insert(auditLogs).values({ actorUserId: actor.id, action: 'office_network.status_changed', entityType: 'office_network', entityId: network.id, metadata: JSON.stringify({ active: network.active }) }); return jsonOk(network); } catch (error) { return jsonError(error); } }
