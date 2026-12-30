import { z } from 'zod';

export const attendanceMutationSchema = z.object({ shiftId: z.string().uuid().optional() }).strict();
