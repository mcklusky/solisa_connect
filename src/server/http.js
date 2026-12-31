import { ZodError } from 'zod';

export function httpError(status, message, code) { return Object.assign(new Error(message), { status, code }); }

export function jsonOk(data, requestId = crypto.randomUUID()) { return Response.json({ data, error: null, requestId }); }

// Errors caused by what the client sent, which would otherwise surface as a 500.
function asClientError(error) {
  if (error instanceof ZodError) return httpError(400, error.issues.map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': ')).join('; '));
  if (error instanceof SyntaxError) return httpError(400, 'Request body must be valid JSON');
  const { code, detail } = error.cause || error; // Drizzle wraps Postgres errors, except from db.batch
  if (code === '22P02') return httpError(400, 'Invalid identifier');
  if (code === '23503') return httpError(400, 'A referenced record does not exist');
  if (code === '23505') return httpError(409, `${/^Key \((\w+)\)=/.exec(detail)?.[1].replaceAll('_', ' ') || 'This record'} is already in use`);
  return error;
}

export function jsonError(original, requestId = crypto.randomUUID()) {
  const error = asClientError(original);
  const status = error.status || 500;
  return Response.json({ data: null, error: { code: error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'), message: status === 500 ? 'An unexpected error occurred.' : error.message }, requestId }, { status });
}
