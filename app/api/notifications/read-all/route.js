import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { notifications } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function POST() {
  try {
    const { user } = await requireSession();
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
    return jsonOk({ unread: 0 });
  } catch (error) { return jsonError(error); }
}
