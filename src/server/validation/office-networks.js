import { z } from 'zod';
import { isIP } from 'node:net';
export const createOfficeNetworkSchema = z.object({ name: z.string().trim().min(2).max(120), ipAddress: z.string().trim().refine((value) => isIP(value) !== 0, 'Enter a valid IPv4 or IPv6 address') }).strict();
