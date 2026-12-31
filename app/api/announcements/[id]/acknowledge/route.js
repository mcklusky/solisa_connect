import { and, eq } from 'drizzle-orm';
import { announcementAcknowledgements, announcements } from '../../../../../src/db/schema';
import { db } from '../../../../../src/db/client';
import { announcementVisibleTo } from '../../../../../src/server/auth/account';
import { requireAuthenticatedPermission } from '../../../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../../../src/server/http';

export async function POST(request, { params }) { try { const { id } = await params; const actor = await requireAuthenticatedPermission('announcements.read'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const announcement = (await db.select().from(announcements).where(and(eq(announcements.id, id), announcementVisibleTo(actor))).limit(1))[0]; if (!announcement) { const error = new Error('Announcement not found'); error.status = 404; throw error; } const [acknowledgement] = await db.insert(announcementAcknowledgements).values({ announcementId: id, userId: actor.id }).onConflictDoNothing().returning(); return jsonOk(acknowledgement || { announcementId: id, userId: actor.id, acknowledged: true }); } catch (error) { return jsonError(error); } }
