import { z } from 'zod';
export const registerDocumentSchema = z.object({ title: z.string().trim().min(2).max(180), description: z.string().trim().max(1000).optional(), category: z.string().trim().min(2).max(80), storageKey: z.string().startsWith('private/'), mimeType: z.string().min(1).max(120), sizeBytes: z.number().int().positive().max(10 * 1024 * 1024) }).strict();
