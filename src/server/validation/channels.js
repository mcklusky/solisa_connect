import { z } from 'zod';
export const createChannelSchema = z.object({ name: z.string().trim().min(2).max(120), description: z.string().trim().max(500).optional(), channelType: z.enum(['group', 'department', 'company']).default('group') }).strict();
export const directChannelSchema = z.object({ employeeId: z.string().uuid() }).strict();
export const addMembersSchema = z.object({ employeeIds: z.array(z.string().uuid()).min(1).max(100) }).strict();
