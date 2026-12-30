import { z } from 'zod';
export const updateTaskSchema = z.object({ status: z.enum(['todo', 'in_progress', 'blocked', 'done']).optional(), priority: z.enum(['low', 'medium', 'high', 'urgent']).optional() }).strict().refine((value) => Object.keys(value).length > 0, 'At least one task field is required');
