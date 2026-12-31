import { desc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/client';
import { knowledgeBase } from '../../../src/db/schema';
import { httpError, jsonError, jsonOk } from '../../../src/server/http';
import { registerDocumentSchema } from '../../../src/server/validation/documents';
import { requireSession } from '../../../src/server/auth/session';

export async function GET() { try { await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } return jsonOk(await db.select({ id: knowledgeBase.id, title: knowledgeBase.title, description: knowledgeBase.description, category: knowledgeBase.category, mimeType: knowledgeBase.mimeType, sizeBytes: knowledgeBase.sizeBytes, createdAt: knowledgeBase.createdAt }).from(knowledgeBase).where(eq(knowledgeBase.active, true)).orderBy(desc(knowledgeBase.createdAt))); } catch (error) { return jsonError(error); } }
export async function POST(request) { try { const session = await requireSession(); if (!db) { const error = new Error('Database is not configured'); error.status = 503; throw error; } const input = registerDocumentSchema.parse(await request.json()); if (!input.storageKey.startsWith(`private/${session.user.id}/`)) throw httpError(403, 'You can only register files you uploaded'); const [document] = await db.insert(knowledgeBase).values({ ...input, uploadedBy: session.user.id }).returning(); return jsonOk(document); } catch (error) { return jsonError(error); } }
