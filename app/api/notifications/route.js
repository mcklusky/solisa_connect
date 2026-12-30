import { desc, eq, isNull } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { notifications } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const items = await db.select().from(notifications).where(eq(notifications.userId, session.user.id)).orderBy(desc(notifications.createdAt)).limit(50); return jsonOk({ items, unread: items.filter((item) => !item.readAt).length }); } catch (error) { return jsonError(error); } }
