import { randomUUID } from 'node:crypto';
import { requireSession } from '../../../../src/server/auth/session';
import { jsonError, jsonOk } from '../../../../src/server/http';
import { createUploadUrl } from '../../../../src/server/integrations/s3';
import { uploadRequestSchema } from '../../../../src/server/validation/uploads';

export async function POST(request) { try { const session = await requireSession(); const input = uploadRequestSchema.parse(await request.json()); const safeName = input.filename.replace(/[^a-zA-Z0-9._-]/g, '_'); const key = `private/${session.user.id}/${randomUUID()}-${safeName}`; const uploadUrl = await createUploadUrl({ key, contentType: input.contentType, contentLength: input.contentLength }); return jsonOk({ uploadUrl, key, expiresIn: 300 }); } catch (error) { return jsonError(error); } }
