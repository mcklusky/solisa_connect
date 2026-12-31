import { z } from 'zod';
import { isIP } from 'node:net';

const between = (min, max, message) => z.number().min(min, message).max(max, message);
export const coordinates = { latitude: between(-90, 90, 'Latitude must be between -90 and 90'), longitude: between(-180, 180, 'Longitude must be between -180 and 180') };

export const createOfficeNetworkSchema = z.object({
  name: z.string().trim().min(2).max(120),
  ipAddress: z.string().trim().refine((value) => isIP(value) !== 0, 'Enter a valid IPv4 or IPv6 address').optional(),
  location: z.object({ ...coordinates, radiusMetres: between(50, 1000, 'The allowed distance must be between 50 and 1,000 metres').int() }).strict().optional()
}).strict().refine(({ ipAddress, location }) => ipAddress || location, 'Add a location, a network, or both');
