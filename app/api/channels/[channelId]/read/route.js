import { and, eq, ne, sql } from 'drizzle-orm';
import { messageReads, messages } from '../../../../../src/db/schema';
import { db } from '../../../../../src/db/client';
import { requireSession } from '../../../../../src/server/auth/session';
import { requireChannelMember } from '../../../../../src/server/channels';
import { jsonError, jsonOk } from '../../../../../src/server/http';

export async function POST(request, { params }) {
  try {
    const { channelId } = await params;
    const { user } = await requireSession();
    await requireChannelMember(channelId, user.id);
    await db.insert(messageReads).select(db.select({ messageId: messages.id, userId: sql`${user.id}::uuid`.as('user_id'), readAt: sql`now()`.as('read_at') }).from(messages).where(and(eq(messages.channelId, channelId), ne(messages.senderId, user.id)))).onConflictDoNothing();
    return jsonOk({ channelId, unread: 0 });
  } catch (error) { return jsonError(error); }
}
