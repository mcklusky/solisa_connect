import { desc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { tasks } from '../../../src/db/schema';
import { requireSession } from '../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../src/server/http';
import { createTaskSchema } from '../../../src/server/validation/tasks';

export async function GET() { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select().from(tasks).where(eq(tasks.assigneeId, session.user.id)).orderBy(desc(tasks.createdAt))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = createTaskSchema.parse(await request.json()); const [task] = await db.insert(tasks).values({ ...input, dueAt: input.dueAt ? new Date(input.dueAt) : undefined, createdBy: session.user.id, assigneeId: session.user.id }).returning(); return jsonOk(task); } catch (error) { return jsonError(error); } }
