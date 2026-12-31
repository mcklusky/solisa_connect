import { and, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { channelMembers, communicationChannels } from '../db/schema';
import { httpError } from './http';

export async function requireChannelMember(channelId, userId) {
  const [membership] = await db.select({ role: channelMembers.role, channelType: communicationChannels.channelType }).from(channelMembers).innerJoin(communicationChannels, eq(communicationChannels.id, channelMembers.channelId)).where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, userId))).limit(1);
  if (!membership) throw httpError(403, 'You are not a member of this channel');
  return membership;
}
