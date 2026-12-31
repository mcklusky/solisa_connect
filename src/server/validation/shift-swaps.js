import { z } from 'zod';

const upcoming = z.string().datetime().transform((value) => new Date(value)).refine((start) => start > new Date(), 'Choose a shift that has not started yet');
export const createShiftSwapSchema = z.object({ colleagueId: z.string().uuid(), myShiftAt: upcoming, theirShiftAt: upcoming, note: z.string().trim().max(500).optional() }).strict().refine(({ myShiftAt, theirShiftAt }) => myShiftAt.getTime() !== theirShiftAt.getTime(), 'The two shifts cannot start at the same time');
export const answerShiftSwapSchema = z.object({ status: z.enum(['accepted', 'declined', 'withdrawn']) }).strict();
