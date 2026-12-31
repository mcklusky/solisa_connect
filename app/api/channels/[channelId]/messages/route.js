import { and, asc, eq } from 'drizzle-orm';
import { channelMembers, messages } from '../../../../../src/db/schema';
import { db } from '../../../../../src/db/client';
import { requireSession } from '../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { createMessageSchema } from '../../../../../src/server/validation/messages';
import Ably from 'ably';

async function member(channelId, userId) { return (await db.select().from(channelMembers).where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, userId))).limit(1))[0]; }
export async function GET(request, { params }) { try { const { channelId } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } if (!await member(channelId, session.user.id)) { const error = new Error('You are not a member of this channel'); error.status = 403; throw error; } return jsonOk(await db.select().from(messages).where(eq(messages.channelId, channelId)).orderBy(asc(messages.createdAt)).limit(100)); } catch (error) { return jsonError(error); } }
export async function POST(request, { params }) { try { const { channelId } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } if (!await member(channelId, session.user.id)) { const error = new Error('You are not a member of this channel'); error.status = 403; throw error; } const input = createMessageSchema.parse(await request.json()); const [message] = await db.insert(messages).values({ ...input, channelId: channelId, senderId: session.user.id }).returning(); if (process.env.ABLY_API_KEY) { const ably = new Ably.Rest(process.env.ABLY_API_KEY); await ably.channels.get(`channel:${channelId}`).publish('message', message); } return jsonOk(message); } catch (error) { return jsonError(error); } }
