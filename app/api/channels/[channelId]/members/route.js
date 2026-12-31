import { asc, eq } from 'drizzle-orm';
import { auditLogs, channelMembers, communicationChannels, employees, notifications, users } from '../../../../../src/db/schema';
import { db } from '../../../../../src/db/client';
import { requirePermission } from '../../../../../src/server/auth/authorization';
import { requireSession } from '../../../../../src/server/auth/session';
import { requireChannelMember } from '../../../../../src/server/channels';
import { findActiveUserIds } from '../../../../../src/server/employees';
import { httpError, jsonError, jsonOk } from '../../../../../src/server/http';
import { addMembersSchema } from '../../../../../src/server/validation/channels';

export async function GET(request, { params }) {
  try {
    const { channelId } = await params;
    const { user } = await requireSession();
    await requireChannelMember(channelId, user.id);
    return jsonOk(await db.select({ userId: users.id, employeeId: employees.id, name: users.name, jobTitle: employees.jobTitle, role: channelMembers.role }).from(channelMembers).innerJoin(users, eq(users.id, channelMembers.userId)).leftJoin(employees, eq(employees.userId, users.id)).where(eq(channelMembers.channelId, channelId)).orderBy(asc(users.name)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request, { params }) {
  try {
    const { channelId } = await params;
    const { user } = await requireSession();
    const membership = await requireChannelMember(channelId, user.id);
    if (membership.role !== 'admin') throw httpError(403, 'Only a channel administrator can add people');
    requirePermission(user, 'employees.read');
    const { employeeIds } = addMembersSchema.parse(await request.json());
    const userIds = await findActiveUserIds(employeeIds);
    const [channel] = await db.select({ name: communicationChannels.name }).from(communicationChannels).where(eq(communicationChannels.id, channelId));
    const added = await db.insert(channelMembers).values(userIds.map((userId) => ({ channelId, userId }))).onConflictDoNothing().returning();
    if (added.length) await db.batch([
      db.insert(notifications).values(added.map(({ userId }) => ({ userId, type: 'channel', title: `Added to ${channel.name}`, body: `${user.name} added you to this channel.`, href: `/messages?channel=${channelId}` }))),
      db.insert(auditLogs).values({ actorUserId: user.id, action: 'channel.members_added', entityType: 'channel', entityId: channelId, metadata: JSON.stringify({ channel: channel.name, added: added.length }) })
    ]);
    return jsonOk({ added: added.length });
  } catch (error) { return jsonError(error); }
}
