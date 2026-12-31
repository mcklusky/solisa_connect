import { desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../../src/db/client';
import { auditLogs, communicationChannels, employees, officeNetworks, users } from '../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';

const person = alias(users, 'person');
// "subject" is the person, network or channel that was changed.
export async function GET() { try { await requireAuthenticatedPermission('roles.manage'); return jsonOk(await db.select({ ...getTableColumns(auditLogs), actorName: users.name, subject: sql`coalesce(${person.name}, ${officeNetworks.name}, ${communicationChannels.name})` }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorUserId)).leftJoin(employees, eq(employees.id, auditLogs.entityId)).leftJoin(person, eq(person.id, employees.userId)).leftJoin(officeNetworks, eq(officeNetworks.id, auditLogs.entityId)).leftJoin(communicationChannels, eq(communicationChannels.id, auditLogs.entityId)).orderBy(desc(auditLogs.createdAt)).limit(100)); } catch (error) { return jsonError(error); } }
