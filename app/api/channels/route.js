import { and, eq } from 'drizzle-orm';
import { channelMembers, communicationChannels } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createChannelSchema } from '../../../src/server/validation/channels';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select({ channel: communicationChannels, membership: channelMembers }).from(channelMembers).innerJoin(communicationChannels, eq(communicationChannels.id, channelMembers.channelId)).where(and(eq(channelMembers.userId, session.user.id), eq(communicationChannels.archived, false)))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createChannelSchema.parse(await request.json()); const channel = await db.transaction(async (tx) => { const [created] = await tx.insert(communicationChannels).values({ ...input, createdBy: session.user.id }).returning(); await tx.insert(channelMembers).values({ channelId: created.id, userId: session.user.id, role: 'admin' }); return created; }); return jsonOk(channel); } catch (error) { return jsonError(error); } }
