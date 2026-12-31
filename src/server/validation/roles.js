import { z } from 'zod';
import { PERMISSIONS } from '../auth/authorization';
export const updateRoleSchema = z.object({ permissions: z.array(z.enum(PERMISSIONS)) }).strict();
