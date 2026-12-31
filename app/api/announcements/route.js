import { and, desc, gt, isNull, or } from 'drizzle-orm';
import { announcements } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { announcementVisibleTo } from '../../../src/server/auth/account';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createAnnouncementSchema } from '../../../src/server/validation/announcements';
import { requireSession } from '../../../src/server/auth/session';
import { requirePermission } from '../../../src/server/auth/authorization';

export async function GET() { try { const actor = await requireAuthenticatedPermission('announcements.read'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const now = new Date(); return jsonOk(await db.select().from(announcements).where(and(or(isNull(announcements.expiresAt), gt(announcements.expiresAt, now)), announcementVisibleTo(actor))).orderBy(desc(announcements.pinned), desc(announcements.publishedAt))); } catch (error) { return jsonError(error); } }

export async function POST(request) { try { const session = await requireSession(); requirePermission(session.user, 'announcements.manage'); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createAnnouncementSchema.parse(await request.json()); const record = (await db.insert(announcements).values({ ...input, authorUserId: session.user.id, publishedAt: new Date() }).returning())[0]; return jsonOk(record); } catch (error) { return jsonError(error); } }
