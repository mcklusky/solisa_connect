import { z } from 'zod';
import { coordinates } from './office-networks';

export const attendanceMutationSchema = z.object({ location: z.object({ ...coordinates, accuracy: z.number().min(0) }).strict().optional() }).strict();
