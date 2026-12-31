import { and, desc, eq, getTableColumns, gt, isNull, or } from 'drizzle-orm';
import { announcementAcknowledgements, announcements, notifications, users } from '../../../src/db/schema';
import { db } from '../../../src/db/client';
import { announcementRecipients, announcementVisibleTo } from '../../../src/server/auth/account';
import { hasPermission } from '../../../src/server/auth/authorization';
import { requireAuthenticatedPermission } from '../../../src/server/auth/guards';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createAnnouncementSchema } from '../../../src/server/validation/announcements';

export async function GET() {
  try {
    const actor = await requireAuthenticatedPermission('announcements.read');
    const counted = hasPermission(actor, 'announcements.manage') && { acknowledgements: db.$count(announcementAcknowledgements, eq(announcementAcknowledgements.announcementId, announcements.id)) };
    return jsonOk(await db.select({ ...getTableColumns(announcements), authorName: users.name, acknowledgedAt: announcementAcknowledgements.acknowledgedAt, ...counted }).from(announcements).innerJoin(users, eq(users.id, announcements.authorUserId)).leftJoin(announcementAcknowledgements, and(eq(announcementAcknowledgements.announcementId, announcements.id), eq(announcementAcknowledgements.userId, actor.id))).where(and(or(isNull(announcements.expiresAt), gt(announcements.expiresAt, new Date())), announcementVisibleTo(actor))).orderBy(desc(announcements.pinned), desc(announcements.publishedAt)));
  } catch (error) { return jsonError(error); }
}

export async function POST(request) {
  try {
    const actor = await requireAuthenticatedPermission('announcements.manage');
    const input = createAnnouncementSchema.parse(await request.json());
    const recipients = (await announcementRecipients(input.audience)).filter(({ id }) => id !== actor.id);
    const publish = db.insert(announcements).values({ ...input, authorUserId: actor.id, publishedAt: new Date() }).returning();
    const notify = recipients.length ? [db.insert(notifications).values(recipients.map(({ id }) => ({ userId: id, type: 'announcement', title: input.title, body: `${actor.name} published an announcement.`, href: '/announcements' })))] : [];
    const [[record]] = await db.batch([publish, ...notify]);
    return jsonOk(record);
  } catch (error) { return jsonError(error); }
}
