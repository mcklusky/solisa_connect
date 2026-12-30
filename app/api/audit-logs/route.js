import { desc } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { auditLogs } from '../../../src/db/schema';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';

export async function GET() { try { await requireAuthenticatedPermission('roles.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100)); } catch (error) { return jsonError(error); } }
