import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN, STAFF, ok, pg, row, signIn, startDatabase } from './api-harness';

const HOME = { 'x-forwarded-for': '198.51.100.7' };
const ELSEWHERE = { 'x-forwarded-for': '198.51.100.8' };
const OFFICE = { 'x-forwarded-for': '203.0.113.10' };
const BLOCKED = 'TOO_MANY_ATTEMPTS';

let admin; let staffId;
beforeAll(async () => { ({ admin: { cookie: admin }, staff: { id: staffId } } = await startDatabase()); }, 60_000);
beforeEach(() => pg.query('delete from login_attempts'));
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

// 'in', 'wrong' or TOO_MANY_ATTEMPTS
const attempt = (credentials, headers) => signIn(credentials, headers).then((session) => session ? 'in' : 'wrong', (error) => error.message);
const guess = (credentials, headers) => attempt({ ...credentials, password: 'a-wrong-guess' }, headers);
async function fail(times, credentials, headers) { for (let count = 0; count < times; count += 1) expect(await guess(credentials, headers)).toBe('wrong'); }
const stored = async () => (await row('select count(*)::int as total from login_attempts')).total;

describe('guessing one account', () => {
  it('is refused after five failures, even with the right password', async () => {
    await fail(5, STAFF, HOME);
    expect(await guess(STAFF, HOME)).toBe(BLOCKED);
    expect(await attempt(STAFF, HOME)).toBe(BLOCKED);
    expect(await attempt({ ...STAFF, email: ' STAFF@solis.test ' }, HOME)).toBe(BLOCKED);
  });

  it('does not affect other people, or the same person elsewhere', async () => {
    await fail(5, STAFF, HOME);
    expect(await attempt(ADMIN, HOME)).toBe('in');
    expect(await attempt(STAFF, ELSEWHERE)).toBe('in');
  });

  it('is allowed again after 15 minutes, however often it was retried meanwhile', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-01-01T08:00:00Z') });
    await fail(5, STAFF, HOME);
    vi.setSystemTime(new Date('2030-01-01T08:14:00Z'));
    for (let count = 0; count < 10; count += 1) expect(await guess(STAFF, HOME)).toBe(BLOCKED);
    vi.setSystemTime(new Date('2030-01-01T08:15:01Z'));
    expect(await attempt(STAFF, HOME)).toBe('in');
    expect(await stored()).toBe(0);
  });

  it('starts over after a successful sign-in', async () => {
    await fail(4, STAFF, HOME);
    expect(await attempt(STAFF, HOME)).toBe('in');
    await fail(5, STAFF, HOME);
  });

  it('cannot be sped up with parallel requests', async () => {
    const results = await Promise.all(Array.from({ length: 25 }, () => guess(STAFF, HOME)));
    expect(results.filter((result) => result === 'wrong').length).toBeLessThanOrEqual(5);
  });

  it('is limited across many addresses', async () => {
    await pg.query("insert into login_attempts (email, ip) select $1, '192.0.2.' || n from generate_series(1, 30) n", [STAFF.email]);
    expect(await attempt(STAFF, HOME)).toBe(BLOCKED);
  });

  it('looks the same for an email that has no account', async () => {
    const nobody = { email: 'nobody@solis.test' };
    await fail(5, nobody, HOME);
    expect(await guess(nobody, HOME)).toBe(BLOCKED);
  });

  it('is lifted when an administrator resets the password', async () => {
    const { id, password_hash: original } = await row('select employees.id, password_hash from employees join users on users.id = user_id where user_id = $1', [staffId]);
    await fail(5, STAFF, HOME);
    const { temporaryPassword } = await ok('POST employees/[id]/reset-password', { as: admin, params: { id } });
    expect(await attempt({ email: STAFF.email, password: temporaryPassword }, HOME)).toBe('in');
    await pg.query('update users set password_hash = $1, must_change_password = false where id = $2', [original, staffId]);
  });
});

describe('trying many accounts from one address', () => {
  const spray = (ip) => pg.query("insert into login_attempts (email, ip) select 'person' || n || '@solis.test', $1 from generate_series(1, 100) n", [ip]);

  it('is refused after a hundred failures', async () => {
    await spray(HOME['x-forwarded-for']);
    expect(await attempt(ADMIN, HOME)).toBe(BLOCKED);
    expect(await attempt(ADMIN, ELSEWHERE)).toBe('in');
  });

  it('never locks a whole office out, but still limits each account there', async () => {
    await spray(OFFICE['x-forwarded-for']);
    expect(await attempt(ADMIN, OFFICE)).toBe(BLOCKED);
    await ok('POST office-networks', { as: admin, body: { name: 'Main', ipAddress: OFFICE['x-forwarded-for'] } });
    expect(await attempt(ADMIN, OFFICE)).toBe('in');
    await fail(5, STAFF, OFFICE);
    expect(await guess(STAFF, OFFICE)).toBe(BLOCKED);
  });
});

it('ignores client-supplied addresses unless the proxy is trusted', async () => {
  vi.stubEnv('TRUSTED_PROXY_MODE', 'false');
  for (let count = 1; count <= 5; count += 1) expect(await guess(STAFF, { 'x-forwarded-for': `192.0.2.${count}` })).toBe('wrong');
  expect(await guess(STAFF, { 'x-forwarded-for': '192.0.2.99' })).toBe(BLOCKED);
  // Everyone shares the "unknown" address then, so it must not count towards the per-address limit.
  await pg.query("insert into login_attempts (email, ip) select 'person' || n || '@solis.test', '' from generate_series(1, 100) n");
  expect(await attempt(ADMIN, {})).toBe('in');
});
