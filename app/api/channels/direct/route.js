import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { channelMembers, communicationChannels } from '../../../../src/db/schema';
import { requirePermission } from '../../../../src/server/auth/authorization';
import { requireSession } from '../../../../src/server/auth/session';
import { findActiveUserIds } from '../../../../src/server/employees';
import { httpError, jsonError, jsonOk } from '../../../../src/server/http';
import { directChannelSchema } from '../../../../src/server/validation/channels';

// Opens the conversation between two people, starting it the first time.
export async function POST(request) {
  try {
    const { user } = await requireSession();
    requirePermission(user, 'employees.read');
    const { employeeId } = directChannelSchema.parse(await request.json());
    const [userId] = await findActiveUserIds([employeeId]);
    if (userId === user.id) throw httpError(400, 'Choose a colleague to message, not yourself');
    const directKey = [user.id, userId].sort().join(':');
    const find = async () => (await db.select({ id: communicationChannels.id }).from(communicationChannels).where(eq(communicationChannels.directKey, directKey)))[0];
    const existing = await find();
    if (existing) return jsonOk(existing);
    const id = crypto.randomUUID();
    const started = await db.batch([
      db.insert(communicationChannels).values({ id, name: 'Direct message', channelType: 'direct', directKey, createdBy: user.id }),
      db.insert(channelMembers).values([{ channelId: id, userId: user.id }, { channelId: id, userId }])
    ]).catch((error) => { if (error.code !== '23505') throw error; }); // they opened it at the same moment
    return jsonOk(started ? { id } : await find());
  } catch (error) { return jsonError(error); }
}
