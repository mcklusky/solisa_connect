import { z } from 'zod';
export const uploadRequestSchema = z.object({ filename: z.string().trim().min(1).max(180), contentType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'text/plain']), contentLength: z.number().int().positive().max(10 * 1024 * 1024) }).strict();
