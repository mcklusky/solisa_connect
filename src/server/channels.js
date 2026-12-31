import { and, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { channelMembers } from '../db/schema';
import { httpError } from './http';

export async function requireChannelMember(channelId, userId) {
  const [membership] = await db.select().from(channelMembers).where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, userId))).limit(1);
  if (!membership) throw httpError(403, 'You are not a member of this channel');
  return membership;
}
