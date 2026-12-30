import Ably from 'ably';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';

export async function GET() { try { const session = await requireSession(); if (!process.env.ABLY_API_KEY) { const error = new Error('Realtime messaging is not configured'); error.status = 503; throw error; } const ably = new Ably.Rest(process.env.ABLY_API_KEY); const token = await ably.auth.createTokenRequest({ clientId: session.user.id }); return jsonOk(token); } catch (error) { return jsonError(error); } }
