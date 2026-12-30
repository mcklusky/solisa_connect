import { desc, eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { helpdeskTickets } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { createTicketSchema } from '../../../../src/server/validation/helpdesk';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(helpdeskTickets).where(eq(helpdeskTickets.requesterId, session.user.id)).orderBy(desc(helpdeskTickets.createdAt))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createTicketSchema.parse(await request.json()); const [ticket] = await db.insert(helpdeskTickets).values({ ...input, requesterId: session.user.id }).returning(); return jsonOk(ticket); } catch (error) { return jsonError(error); } }
