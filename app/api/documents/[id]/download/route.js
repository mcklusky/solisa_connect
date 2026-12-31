import { and, eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/client';
import { knowledgeBase } from '../../../../../src/db/schema';
import { requireSession } from '../../../../../src/server/auth/session';
import { httpError, jsonError, jsonOk } from '../../../../../src/server/http';
import { createDownloadUrl } from '../../../../../src/server/integrations/s3';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    await requireSession();
    const [document] = await db.select().from(knowledgeBase).where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.active, true))).limit(1);
    if (!document) throw httpError(404, 'Document not found');
    return jsonOk({ url: await createDownloadUrl({ key: document.storageKey }) });
  } catch (error) { return jsonError(error); }
}
