import { z } from 'zod';

const title = z.string().trim().min(2).max(200);
const description = z.string().trim().max(5000);
const priority = z.enum(['low', 'medium', 'high', 'urgent']);
const status = z.enum(['todo', 'in_progress', 'blocked', 'done']);
const dueAt = z.string().datetime().transform((value) => new Date(value));

export const createTaskSchema = z.object({ title, description: description.nullish(), priority: priority.default('medium'), dueAt: dueAt.nullish(), projectId: z.string().uuid().optional(), assigneeId: z.string().uuid().nullish() }).strict().refine((task) => task.projectId || !task.assigneeId, 'Only a task in a project can be given to someone else');
export const updateTaskSchema = z.object({ title, description: description.nullable(), priority, status, dueAt: dueAt.nullable(), assigneeId: z.string().uuid().nullable() }).partial().strict().refine((value) => Object.keys(value).length > 0, 'At least one task field is required');
export const taskCommentSchema = z.object({ body: z.string().trim().min(1).max(5000) }).strict();
