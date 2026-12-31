import { hash } from 'bcryptjs';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { api, ok, pg, row, signIn, startDatabase } from './api-harness';

const PASSWORD = 'a-password-of-my-own';
let staff; let ama; let afia; let esi;

async function hire(name) {
  const email = `${name.toLowerCase()}@solis.test`;
  const user = await row('insert into users (email, name, password_hash) values ($1, $2, $3) returning id', [email, name, await hash(PASSWORD, 4)]);
  const { id } = await row("insert into employees (user_id, employee_number, job_title) values ($1, $2, 'Midwife') returning id", [user.id, name]);
  await pg.query("insert into employee_roles select $1, id from roles where name = 'EMPLOYEE'", [id]);
  return { id, userId: user.id, cookie: (await signIn({ email, password: PASSWORD })).cookie };
}
beforeAll(async () => { ({ staff } = await startDatabase()); ama = await hire('Ama'); afia = await hire('Afia'); esi = await hire('Esi'); }, 60_000);
afterEach(async () => { await pg.query('delete from shift_swaps'); await pg.query('delete from notifications'); });

const day = (days, hour) => { const start = new Date(Date.now() + days * 86_400_000); start.setUTCHours(hour, 0, 0, 0); return start.toISOString(); };
const NIGHT = day(3, 19); const MORNING = day(5, 7); const LATE = day(6, 14);
const ask = (from, to, myShiftAt = NIGHT, theirShiftAt = MORNING, more = {}) => api('POST shift-swaps', { as: from.cookie, body: { colleagueId: to.id, myShiftAt, theirShiftAt, ...more } });
const answer = (person, id, status) => api('PATCH shift-swaps/[id]', { as: person.cookie, params: { id }, body: { status } });
const list = (person) => ok('GET shift-swaps', { as: person.cookie });
const agree = async (from, to, mine, theirs) => { const { body } = await ask(from, to, mine, theirs); return answer(to, body.data.id, 'accepted'); };
const news = async (person) => (await ok('GET notifications', { as: person.cookie })).items;

describe('shift swaps', () => {
  it('lets Ama ask, Afia accept, and shows each of them their own side', async () => {
    const { status, body: { data: { id } } } = await ask(ama, afia, NIGHT, MORNING, { note: ' Family event ' });
    expect(status).toBe(200);
    expect(await list(ama)).toMatchObject([{ id, sent: true, name: 'Afia', jobTitle: 'Midwife', myShiftAt: NIGHT, theirShiftAt: MORNING, note: 'Family event', status: 'pending' }]);
    expect(await list(afia)).toMatchObject([{ id, sent: false, name: 'Ama', myShiftAt: MORNING, theirShiftAt: NIGHT, status: 'pending' }]);
    expect(await news(afia)).toMatchObject([{ title: 'Ama asks to swap shifts', href: '/swaps', body: expect.stringMatching(/^Your shift on .+, 07:00 for theirs on .+, 19:00\.$/) }]);
    expect(await answer(afia, id, 'accepted')).toMatchObject({ status: 200, body: { data: { id, status: 'accepted' } } });
    expect(await news(ama)).toMatchObject([{ title: 'Afia accepted your shift swap', body: expect.stringMatching(/^You now work .+, 07:00\. They work .+, 19:00\.$/) }]);
    expect((await list(ama))[0].status).toBe('accepted');
  });

  it('hides a swap from everyone else', async () => {
    const { body: { data: { id } } } = await ask(ama, afia);
    expect(await list(esi)).toEqual([]);
    for (const status of ['accepted', 'declined', 'withdrawn']) expect((await answer(esi, id, status)).status).toBe(404);
    expect((await list(ama))[0].status).toBe('pending');
  });

  it('lets only the colleague answer and only the person who asked withdraw, once', async () => {
    const first = (await ask(ama, afia)).body.data.id;
    expect((await answer(ama, first, 'accepted')).status).toBe(403);
    expect((await answer(ama, first, 'declined')).status).toBe(403);
    expect((await answer(afia, first, 'withdrawn')).status).toBe(403);
    expect((await answer(afia, first, 'pending')).status).toBe(400);
    expect((await answer(ama, first, 'withdrawn')).status).toBe(200);
    expect((await answer(afia, first, 'accepted')).status).toBe(409);
    const second = (await ask(ama, afia)).body.data.id;
    expect((await answer(afia, second, 'declined')).status).toBe(200);
    expect((await answer(afia, second, 'accepted')).status).toBe(409);
    expect((await news(afia)).map(({ title }) => title)).toContain('Ama withdrew a shift swap request');
    expect((await news(ama)).map(({ title }) => title)).toEqual(['Afia declined your shift swap']);
  });

  it('counts only one of two answers sent together', async () => {
    const { body: { data: { id } } } = await ask(ama, afia);
    const statuses = (await Promise.all([answer(afia, id, 'accepted'), answer(afia, id, 'declined')])).map(({ status }) => status).sort();
    expect(statuses).toEqual([200, 409]);
  });

  it('refuses requests that make no sense', async () => {
    expect((await ask(ama, ama)).status).toBe(400);
    expect((await ask(ama, { id: '99999999-9999-4999-8999-999999999999' })).status).toBe(400);
    expect((await ask(ama, afia, day(-1, 7), MORNING)).body.error.message).toContain('has not started yet');
    expect((await ask(ama, afia, NIGHT, NIGHT)).body.error.message).toBe('The two shifts cannot start at the same time');
    expect((await api('POST shift-swaps', { as: staff.cookie, body: { colleagueId: afia.id, myShiftAt: NIGHT, theirShiftAt: MORNING } })).status).toBe(403);
    await pg.query('update users set active = false where id = $1', [afia.userId]);
    expect((await ask(ama, afia)).status).toBe(400);
    await pg.query('update users set active = true where id = $1', [afia.userId]);
    expect(await list(ama)).toEqual([]);
  });

  it('allows one open request for a shift, and tells nobody about a refused one', async () => {
    const { body: { data: { id } } } = await ask(ama, afia);
    expect(await ask(ama, esi)).toMatchObject({ status: 409, body: { error: { message: expect.stringContaining('already asked someone') } } });
    expect(await news(esi)).toEqual([]);
    await answer(ama, id, 'withdrawn');
    expect((await ask(ama, esi)).status).toBe(200);
  });

  it('never gives one shift to two people', async () => {
    expect((await agree(ama, afia, NIGHT, MORNING)).status).toBe(200);
    // Ama no longer has the night shift, whichever side of the next swap she is on.
    expect((await ask(ama, esi, NIGHT, LATE)).body.error.message).toMatch(/^You already swapped the shift on /);
    const toAma = (await ask(esi, ama, LATE, NIGHT)).body.data.id;
    expect((await answer(ama, toAma, 'accepted')).status).toBe(409);
    // Afia cannot take a second shift that starts when the night shift does.
    const toAfia = (await ask(esi, afia, NIGHT, LATE)).body.data.id;
    expect((await answer(afia, toAfia, 'accepted')).body.error.message).toMatch(/^You already took a shift on /);
    // The shift she did take can be passed on, or swapped back and then swapped again.
    expect((await agree(ama, afia, MORNING, NIGHT)).status).toBe(200);
    expect((await agree(ama, afia, NIGHT, MORNING)).status).toBe(200);
  });

  it('checks the person who asked again when the colleague accepts', async () => {
    const waiting = (await ask(ama, esi, NIGHT, LATE)).body.data.id;
    expect((await agree(afia, ama, MORNING, NIGHT)).status).toBe(200);
    expect((await answer(esi, waiting, 'accepted')).body.error.message).toMatch(/^Ama already swapped the shift on /);
    expect((await answer(esi, waiting, 'declined')).status).toBe(200);
  });

  it('refuses to accept once a shift has started or the other person has left', async () => {
    const { body: { data: { id } } } = await ask(ama, afia);
    await pg.query('update users set active = false where id = $1', [ama.userId]);
    expect((await answer(afia, id, 'accepted')).body.error.message).toBe('Ama no longer has an active account');
    await pg.query('update users set active = true where id = $1', [ama.userId]);
    await pg.query("update shift_swaps set requester_shift_at = now() - interval '1 minute' where id = $1", [id]);
    expect((await answer(afia, id, 'accepted')).body.error.message).toBe('One of these shifts has already started');
    expect((await list(afia))[0].status).toBe('pending');
  });
});
