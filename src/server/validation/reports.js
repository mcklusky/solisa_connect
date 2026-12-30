import { z } from 'zod';
export const createReportSubmissionSchema = z.object({ templateId: z.string().uuid(), reportDate: z.string().date(), data: z.record(z.string(), z.unknown()) }).strict();
