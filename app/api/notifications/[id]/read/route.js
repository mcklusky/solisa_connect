import { and, eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { notifications } from '../../../../../src/db/schema';
import { requireSession } from '../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../src/server/http';

export async function POST(request, { params }) { try { const { id } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const [notification] = await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), eq(notifications.userId, session.user.id))).returning(); if (!notification) { const error = new Error('Notification not found'); error.status = 404; throw error; } return jsonOk(notification); } catch (error) { return jsonError(error); } }
