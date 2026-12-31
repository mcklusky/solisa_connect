// Runs the real route handlers, session callback, migrations, seed and Neon HTTP driver.
// Only the network hop is replaced: the driver's fetch goes to an in-process Postgres.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { neonConfig } from '@neondatabase/serverless';
import { hash } from 'bcryptjs';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { encode } from 'next-auth/jwt';
import { expect, vi } from 'vitest';

export const ADMIN = { email: 'admin@solis.test', password: 'correct-horse-battery' };
export const STAFF = { email: 'staff@solis.test', password: 'staff-password' };

// Every value is set here so the seed's .env.local loading can never supply real credentials.
const auth = vi.hoisted(() => {
  Object.assign(process.env, {
    DATABASE_URL: 'postgresql://user:password@ep-test.neon.invalid/test', NEXTAUTH_SECRET: 'test-secret', NEXTAUTH_URL: 'http://localhost',
    SOLIS_ADMIN_EMAIL: 'admin@solis.test', SOLIS_ADMIN_PASSWORD: 'correct-horse-battery', SOLIS_ADMIN_NAME: 'Test Admin', SOLIS_ADMIN_EMPLOYEE_NUMBER: 'ADMIN-001',
    ABLY_API_KEY: '', AWS_REGION: 'eu-west-1', AWS_S3_BUCKET: 'test-bucket', AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test', TRUSTED_PROXY_MODE: 'true'
  });
  return { cookie: null };
});

// There is no Next.js request scope here, so pass the cookie in explicitly; decoding and callbacks stay real.
vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getServerSession: (options) => actual.getServerSession({ headers: {}, cookies: auth.cookie ? { 'next-auth.session-token': auth.cookie } : {} }, { getHeader() {}, setHeader() {} }, options) };
});

// Production hashing is slow on purpose; the cheapest cost keeps the suite fast without changing what it checks.
vi.mock('bcryptjs', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, hash: (value) => actual.hash(value, 4) };
});

export const pg = new PGlite({ extensions: { pgcrypto } });
const asText = new Proxy({}, { get: () => (value) => value }); // Neon sends and receives values as text
async function run(client, { query, params }) {
  const { fields, rows } = await client.query(query, params, { rowMode: 'array', parsers: asText, serializers: asText });
  return { fields, rows, rowCount: rows.length, command: '' };
}
neonConfig.fetchFunction = async (url, { body }) => {
  const payload = JSON.parse(body);
  try {
    if (!payload.queries) return Response.json(await run(pg, payload));
    return Response.json({ results: await pg.transaction(async (tx) => { const results = []; for (const query of payload.queries) results.push(await run(tx, query)); return results; }) });
  } catch (error) { return Response.json({ message: error.message, code: error.code, detail: error.detail }, { status: 400 }); }
};

export const routes = import.meta.glob('../app/api/**/route.js');
export async function api(target, { as = null, params = {}, body, headers } = {}) {
  const [method, path] = target.split(' ');
  const handler = (await routes[`../app/api/${path}/route.js`]())[method];
  auth.cookie = as;
  const request = new Request('http://localhost/', { method, headers, body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body) });
  const response = await handler(request, { params: Promise.resolve(params) });
  return { status: response.status, body: await response.json() };
}
export async function ok(target, options) {
  const { status, body } = await api(target, options);
  expect(status, `${target}: ${body.error?.message}`).toBe(200);
  return body.data;
}
export async function signIn({ email, password }, headers = {}) {
  const { authOptions } = await import('../src/auth');
  const user = await authOptions.providers[0].options.authorize({ email, password }, { headers });
  return user && { id: user.id, cookie: await encode({ token: { sub: user.id, name: user.name, email: user.email }, secret: process.env.NEXTAUTH_SECRET }) };
}
export const row = async (query, params) => (await pg.query(query, params)).rows[0];

// A seeded administrator, and a staff member who has no role at all.
export async function startDatabase() {
  for (const { sql } of readMigrationFiles({ migrationsFolder: 'src/db/migrations' })) for (const statement of sql) await pg.exec(statement);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  await import('../src/db/seed.mjs');
  const { id } = await row('insert into users (email, name, password_hash) values ($1, $2, $3) returning id', [STAFF.email, 'Test Staff', await hash(STAFF.password, 4)]);
  await pg.query("insert into employees (user_id, employee_number, job_title) values ($1, 'EMP-001', 'Nurse')", [id]);
  return { admin: await signIn(ADMIN), staff: await signIn(STAFF) };
}

// Someone with the ordinary EMPLOYEE role. "id" is the employee record, "userId" the account.
export async function hire(name) {
  const email = `${name.toLowerCase()}@solis.test`; const password = 'a-password-of-my-own';
  const user = await row('insert into users (email, name, password_hash) values ($1, $2, $3) returning id', [email, name, await hash(password, 4)]);
  const { id } = await row("insert into employees (user_id, employee_number, job_title) values ($1, $2, 'Midwife') returning id", [user.id, name]);
  await pg.query("insert into employee_roles select $1, id from roles where name = 'EMPLOYEE'", [id]);
  return { id, userId: user.id, cookie: (await signIn({ email, password })).cookie };
}
