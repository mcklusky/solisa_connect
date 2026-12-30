import { z } from 'zod';
export const createLeaveRequestSchema = z.object({ leaveType: z.enum(['annual', 'sick', 'personal', 'maternity', 'other']), startDate: z.string().date(), endDate: z.string().date(), reason: z.string().trim().min(3).max(2000) }).strict().refine((value) => value.endDate >= value.startDate, { message: 'End date must be on or after start date', path: ['endDate'] });
