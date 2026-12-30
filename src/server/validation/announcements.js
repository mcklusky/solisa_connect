import { z } from 'zod';
export const createAnnouncementSchema = z.object({ title: z.string().trim().min(3).max(180), body: z.string().trim().min(3).max(10000), audience: z.enum(['company', 'department', 'management', 'hr']).default('company'), pinned: z.boolean().default(false) }).strict();
