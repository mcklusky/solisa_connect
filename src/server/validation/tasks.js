import { z } from 'zod';
export const createTaskSchema = z.object({ title: z.string().trim().min(2).max(200), description: z.string().trim().max(5000).optional(), priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'), dueAt: z.string().datetime().optional() }).strict();
