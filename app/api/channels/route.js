import { and, count, desc, eq, gte, inArray, isNull, ne } from 'drizzle-orm';
import { channelMembers, communicationChannels, messageReads, messages, users } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createChannelSchema } from '../../../src/server/validation/channels';

export async function GET() {
  try {
    const { user } = await requireSession();
    const joined = await db.select({ channel: communicationChannels, membership: channelMembers }).from(channelMembers).innerJoin(communicationChannels, eq(communicationChannels.id, channelMembers.channelId)).where(and(eq(channelMembers.userId, user.id), eq(communicationChannels.archived, false)));
    if (!joined.length) return jsonOk([]);
    const inMyChannels = (column) => inArray(column, joined.map(({ channel }) => channel.id));
    const [members, unread, latest, others] = await Promise.all([
      db.select({ channelId: channelMembers.channelId, total: count() }).from(channelMembers).where(inMyChannels(channelMembers.channelId)).groupBy(channelMembers.channelId),
      // Messages sent before someone joined are history, not unread.
      db.select({ channelId: messages.channelId, total: count() }).from(messages).innerJoin(channelMembers, and(eq(channelMembers.channelId, messages.channelId), eq(channelMembers.userId, user.id), gte(messages.createdAt, channelMembers.joinedAt))).leftJoin(messageReads, and(eq(messageReads.messageId, messages.id), eq(messageReads.userId, user.id))).where(and(inMyChannels(messages.channelId), ne(messages.senderId, user.id), isNull(messageReads.messageId))).groupBy(messages.channelId),
      db.selectDistinctOn([messages.channelId], { channelId: messages.channelId, body: messages.body, createdAt: messages.createdAt, senderId: messages.senderId, senderName: users.name }).from(messages).innerJoin(users, eq(users.id, messages.senderId)).where(inMyChannels(messages.channelId)).orderBy(messages.channelId, desc(messages.createdAt)),
      db.select({ channelId: channelMembers.channelId, name: users.name, active: users.active }).from(channelMembers).innerJoin(communicationChannels, eq(communicationChannels.id, channelMembers.channelId)).innerJoin(users, eq(users.id, channelMembers.userId)).where(and(inMyChannels(channelMembers.channelId), eq(communicationChannels.channelType, 'direct'), ne(users.id, user.id)))
    ]);
    const activity = (item) => new Date(item.lastMessage?.createdAt || item.channel.createdAt);
    // A one-to-one conversation is named after the other person.
    return jsonOk(joined.map((item) => ({ ...item, other: others.find((row) => row.channelId === item.channel.id) })).map(({ other, ...item }) => ({
      ...item,
      ...(other && { channel: { ...item.channel, name: other.name }, ended: !other.active }),
      members: members.find((row) => row.channelId === item.channel.id).total,
      unread: unread.find((row) => row.channelId === item.channel.id)?.total || 0,
      lastMessage: latest.find((row) => row.channelId === item.channel.id) || null
    })).sort((a, b) => activity(b) - activity(a)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const { user } = await requireSession();
    const input = createChannelSchema.parse(await request.json());
    const id = crypto.randomUUID();
    const [[channel]] = await db.batch([
      db.insert(communicationChannels).values({ ...input, id, createdBy: user.id }).returning(),
      db.insert(channelMembers).values({ channelId: id, userId: user.id, role: 'admin' })
    ]);
    return jsonOk(channel);
  } catch (error) { return jsonError(error); }
}
