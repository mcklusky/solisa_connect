import { and, eq } from 'drizzle-orm';
import { channelMembers, messageReads, messages } from '../../../../../../../src/db/schema';
import { db } from '../../../../../../../src/db/client';
import { requireSession } from '../../../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../../../src/server/http';

export async function POST(request, { params }) { try { const { channelId, messageId } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const member = (await db.select().from(channelMembers).where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, session.user.id))).limit(1))[0]; const message = (await db.select().from(messages).where(and(eq(messages.id, messageId), eq(messages.channelId, channelId))).limit(1))[0]; if (!member || !message) { const error = new Error('Message not found'); error.status = 404; throw error; } const [read] = await db.insert(messageReads).values({ messageId: messageId, userId: session.user.id }).onConflictDoNothing().returning(); return jsonOk(read || { messageId: messageId, userId: session.user.id, read: true }); } catch (error) { return jsonError(error); } }
