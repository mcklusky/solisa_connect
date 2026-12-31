import { and, eq } from 'drizzle-orm';
import { db } from '../../../../src/db/client';
import { tasks } from '../../../../src/db/schema';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { updateTaskSchema } from '../../../../src/server/validation/task-update';

export async function PATCH(request, { params }) { try { const { id } = await params; const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = updateTaskSchema.parse(await request.json()); const [task] = await db.update(tasks).set(input).where(and(eq(tasks.id, id), eq(tasks.assigneeId, session.user.id))).returning(); if (!task) { const error = new Error('Task not found or not assigned to you'); error.status = 404; throw error; } return jsonOk(task); } catch (error) { return jsonError(error); } }
