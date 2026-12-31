import { and, asc, eq, getTableColumns, or } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { taskComments, tasks, users } from '../../../../../src/db/schema';
import { requireSession } from '../../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../../src/server/http';
import { z } from 'zod';

const commentSchema = z.object({ body: z.string().trim().min(1).max(5000) }).strict();
async function accessibleTask(id, userId) { return (await db.select().from(tasks).where(and(eq(tasks.id, id), or(eq(tasks.assigneeId, userId), eq(tasks.createdBy, userId)))).limit(1))[0]; }
export async function GET(request, { params }) { try { const { id } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } if (!await accessibleTask(id, session.user.id)) { const error = new Error('Task not found'); error.status = 404; throw error; } return jsonOk(await db.select({ ...getTableColumns(taskComments), authorName: users.name }).from(taskComments).innerJoin(users, eq(users.id, taskComments.authorId)).where(eq(taskComments.taskId, id)).orderBy(asc(taskComments.createdAt))); } catch (error) { return jsonError(error); } }
export async function POST(request, { params }) { try { const { id } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } if (!await accessibleTask(id, session.user.id)) { const error = new Error('Task not found'); error.status = 404; throw error; } const input = commentSchema.parse(await request.json()); const [comment] = await db.insert(taskComments).values({ taskId: id, authorId: session.user.id, body: input.body }).returning(); return jsonOk({ ...comment, authorName: session.user.name }); } catch (error) { return jsonError(error); } }
