import { z } from 'zod';

export const createEmployeeSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().toLowerCase().email().max(254), employeeNumber: z.string().trim().min(1).max(40), jobTitle: z.string().trim().min(2).max(120), departmentId: z.string().uuid().nullable().optional(), joinedAt: z.string().date().nullable().optional(), roles: z.array(z.string()).min(1).optional() }).strict();
export const updateEmployeeSchema = createEmployeeSchema.partial().extend({ active: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0, 'At least one employee field is required');
// bcrypt ignores everything after 72 bytes.
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(12).refine((value) => new TextEncoder().encode(value).length <= 72, 'Too long: use at most 72 characters') }).strict().refine((value) => value.newPassword !== value.currentPassword, { message: 'Choose a password you are not already using', path: ['newPassword'] });
