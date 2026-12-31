import { and, eq, ne } from 'drizzle-orm';
import { auditLogs, channelMembers } from '../../../../../../src/db/schema';
import { db } from '../../../../../../src/db/client';
import { requireSession } from '../../../../../../src/server/auth/session';
import { requireChannelMember } from '../../../../../../src/server/channels';
import { httpError, jsonError, jsonOk } from '../../../../../../src/server/http';

export async function DELETE(request, { params }) {
  try {
    const { channelId, userId } = await params;
    const { user } = await requireSession();
    const membership = await requireChannelMember(channelId, user.id);
    const leaving = userId === user.id;
    if (!leaving && membership.role !== 'admin') throw httpError(403, 'Only a channel administrator can remove people');
    if (membership.channelType === 'direct') throw httpError(409, 'You cannot leave a conversation between two people');
    const inChannel = eq(channelMembers.channelId, channelId);
    if (leaving && membership.role === 'admin') {
      const [otherAdmin] = await db.select().from(channelMembers).where(and(inChannel, eq(channelMembers.role, 'admin'), ne(channelMembers.userId, user.id))).limit(1);
      if (!otherAdmin) throw httpError(409, 'You are the only administrator of this channel, so you cannot leave it');
    }
    const [removed] = await db.delete(channelMembers).where(and(inChannel, eq(channelMembers.userId, userId))).returning();
    if (!removed) throw httpError(404, 'This person is not in the channel');
    await db.insert(auditLogs).values({ actorUserId: user.id, action: leaving ? 'channel.left' : 'channel.member_removed', entityType: 'channel', entityId: channelId, metadata: JSON.stringify({ userId }) });
    return jsonOk({ userId });
  } catch (error) { return jsonError(error); }
}
