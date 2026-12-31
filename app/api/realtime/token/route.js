import Ably from 'ably';
import { eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { channelMembers } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError } from '../../../../src/server/http';

export async function GET() {
  try {
    const session = await requireSession();
    if (!process.env.ABLY_API_KEY) { const error = new Error('Realtime messaging is not configured'); error.status = 503; throw error; }
    if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; }
    const memberships = await db.select({ channelId: channelMembers.channelId }).from(channelMembers).where(eq(channelMembers.userId, session.user.id));
    if (!memberships.length) { const error = new Error('You are not a member of any channel'); error.status = 403; throw error; }
    // No publish: messages go through the API, which stores them before broadcasting.
    const capability = Object.fromEntries(memberships.map(({ channelId }) => [`channel:${channelId}`, ['subscribe', 'presence']]));
    const ably = new Ably.Rest(process.env.ABLY_API_KEY);
    // Ably's authUrl needs the bare token request, not the usual { data } envelope.
    return Response.json(await ably.auth.createTokenRequest({ clientId: session.user.id, capability }));
  } catch (error) { return jsonError(error); }
}
