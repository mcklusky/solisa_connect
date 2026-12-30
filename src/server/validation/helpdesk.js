import { z } from 'zod';
export const createTicketSchema = z.object({ category: z.enum(['hardware', 'software', 'access', 'network', 'other']), subject: z.string().trim().min(3).max(180), description: z.string().trim().min(5).max(5000), priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal') }).strict();
