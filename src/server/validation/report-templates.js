import { z } from 'zod';
export const createReportTemplateSchema = z.object({ name: z.string().trim().min(3).max(160), departmentId: z.string().uuid().optional(), schema: z.record(z.string(), z.unknown()) }).strict();
