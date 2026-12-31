import { z } from 'zod';

const name = z.string().trim().min(2).max(120);
const description = z.string().trim().max(500);
export const createProjectSchema = z.object({ name, description: description.optional() }).strict();
export const updateProjectSchema = z.object({ name, description: description.nullable(), status: z.enum(['active', 'archived']) }).partial().strict().refine((value) => Object.keys(value).length > 0, 'At least one project field is required');
