import { z } from 'zod';

const field = z.object({ label: z.string().trim().min(1).max(120), type: z.enum(['text', 'number', 'textarea']), required: z.boolean().default(false) }).strict();
// Answers are stored under each field's label, so two fields cannot share one.
const fields = z.array(field).max(40).refine((list) => new Set(list.map(({ label }) => label.toLowerCase())).size === list.length, 'Each field needs a different name');

export const createReportTemplateSchema = z.object({ name: z.string().trim().min(3).max(160), departmentId: z.string().uuid().optional(), schema: z.object({ fields }).strict() }).strict();
