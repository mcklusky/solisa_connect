import { z } from 'zod';

const title = z.string().trim().min(2).max(200);
const description = z.string().trim().max(5000);
const priority = z.enum(['low', 'medium', 'high', 'urgent']);
const status = z.enum(['todo', 'in_progress', 'blocked', 'done']);
const repeat = z.enum(['daily', 'weekdays', 'weekly', 'monthly']);
const dueAt = z.string().datetime().transform((value) => new Date(value));

export const createTaskSchema = z.object({ title, description: description.nullish(), priority: priority.default('medium'), dueAt: dueAt.nullish(), repeat: repeat.nullish(), projectId: z.string().uuid().optional(), parentId: z.string().uuid().optional(), assigneeId: z.string().uuid().nullish() }).strict();
export const updateTaskSchema = z.object({ title, description: description.nullable(), priority, status, dueAt: dueAt.nullable(), repeat: repeat.nullable(), assigneeId: z.string().uuid().nullable() }).partial().strict().refine((value) => Object.keys(value).length > 0, 'At least one task field is required');
export const taskCommentSchema = z.object({ body: z.string().trim().min(1).max(5000) }).strict();
