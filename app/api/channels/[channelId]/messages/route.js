import Ably from 'ably';
import { desc, eq, getTableColumns } from 'drizzle-orm';
import { messages, users } from '../../../../../src/db/schema';
import { db } from '../../../../../src/db/client';
import { requireSession } from '../../../../../src/server/auth/session';
import { requireChannelMember } from '../../../../../src/server/channels';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { createMessageSchema } from '../../../../../src/server/validation/messages';

export async function GET(request, { params }) {
  try {
    const { channelId } = await params;
    const { user } = await requireSession();
    await requireChannelMember(channelId, user.id);
    // shortcut: only the newest 100 messages are served; add a "before" cursor when people need to scroll further back.
    const newest = await db.select({ ...getTableColumns(messages), senderName: users.name }).from(messages).innerJoin(users, eq(users.id, messages.senderId)).where(eq(messages.channelId, channelId)).orderBy(desc(messages.createdAt)).limit(100);
    return jsonOk(newest.reverse());
  } catch (error) { return jsonError(error); }
}

export async function POST(request, { params }) {
  try {
    const { channelId } = await params;
    const { user } = await requireSession();
    await requireChannelMember(channelId, user.id);
    const input = createMessageSchema.parse(await request.json());
    const [saved] = await db.insert(messages).values({ ...input, channelId, senderId: user.id }).returning();
    const message = { ...saved, senderName: user.name };
    if (process.env.ABLY_API_KEY) {
      // The message is already stored, so a failed broadcast must not make the sender send it twice.
      await new Ably.Rest(process.env.ABLY_API_KEY).channels.get(`channel:${channelId}`).publish('message', message).catch((error) => console.error('Realtime broadcast failed', error.message));
    }
    return jsonOk(message);
  } catch (error) { return jsonError(error); }
}
