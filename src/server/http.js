import { ZodError } from 'zod';

export function jsonOk(data, requestId = crypto.randomUUID()) { return Response.json({ data, error: null, requestId }); }

function badRequestMessage(error) {
  if (error instanceof ZodError) return error.issues.map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': ')).join('; ');
  if (error instanceof SyntaxError) return 'Request body must be valid JSON';
  if (error.cause?.code === '22P02') return 'Invalid identifier'; // Postgres: malformed uuid
  return null;
}

export function jsonError(error, requestId = crypto.randomUUID()) {
  const badRequest = badRequestMessage(error);
  const status = badRequest ? 400 : error.status || 500;
  const code = (!badRequest && error.code) || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  return Response.json({ data: null, error: { code, message: badRequest || (status === 500 ? 'An unexpected error occurred.' : error.message) }, requestId }, { status });
}
