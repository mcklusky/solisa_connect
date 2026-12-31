import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, hire, ok, pg, row, startDatabase } from './api-harness';

let ama; let afia; let esi; let projectId; let server; // Esi is never in the project
beforeAll(async () => { await startDatabase(); server = await import('../src/server/tasks'); ama = await hire('Ama'); afia = await hire('Afia'); esi = await hire('Esi'); }, 60_000);
beforeEach(async () => {
  for (const table of ['notifications', 'task_comments', 'tasks', 'project_members', 'projects']) await pg.query(`delete from ${table}`);
  projectId = (await ok('POST projects', { as: ama.cookie, body: { name: 'Theatre refit' } })).id;
  await ok('POST projects/[id]/members', { as: ama.cookie, params: { id: projectId }, body: { employeeIds: [afia.id] } });
});

const call = (person, target, params, body) => api(target, { as: person.cookie, params, body });
const add = (person, body) => ok('POST tasks', { as: person.cookie, body: { title: 'Ward round', ...body } });
const edit = (person, { id }, body) => call(person, 'PATCH tasks/[id]', { id }, body);
const mine = async (person) => (await ok('GET tasks', { as: person.cookie })).map(({ title }) => title).sort();
const board = async () => (await pg.query('select * from tasks order by created_at')).rows;
const ahead = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

describe('subtasks', () => {
  it('join their task’s project, and come with it in the list of the person doing the task', async () => {
    const parent = await add(ama, { projectId, assigneeId: ama.userId });
    const part = await add(ama, { title: 'Count beds', parentId: parent.id, assigneeId: afia.userId, dueAt: '2020-01-05T09:00:00Z' });
    expect(part).toMatchObject({ projectId, parentId: parent.id, parentTitle: 'Ward round', projectName: 'Theatre refit', assigneeName: 'Afia' });
    expect(await mine(ama)).toEqual(['Count beds', 'Ward round']);
    expect(await mine(afia)).toEqual(['Count beds']);
    expect((await ok('GET notifications', { as: afia.cookie })).items[0]).toMatchObject({ title: 'Ama gave you a task', href: `/projects/${projectId}?task=${part.id}` });
    expect(await ok('GET projects', { as: ama.cookie })).toMatchObject([{ open: 1, overdue: 1 }]);
  });

  it('stay as private as their task', async () => {
    const parent = await add(ama); const shared = await add(ama, { projectId });
    expect(await add(ama, { title: 'Part', parentId: parent.id })).toMatchObject({ projectId: null, assigneeId: ama.userId, parentTitle: 'Ward round' });
    expect((await call(afia, 'POST tasks', {}, { title: 'Sneak in', parentId: parent.id })).status).toBe(404);
    expect((await call(esi, 'POST tasks', {}, { title: 'Sneak in', parentId: shared.id })).status).toBe(404);
    expect((await call(ama, 'POST tasks', {}, { title: 'For Afia', parentId: parent.id, assigneeId: afia.userId })).body.error.message).toBe('Only a task in a project can be given to someone else');
    expect((await call(ama, 'POST tasks', {}, { title: 'For Esi', parentId: shared.id, assigneeId: esi.userId })).status).toBe(400);
    // The task decides the project, whatever else is sent.
    expect(await add(ama, { title: 'Moved', parentId: parent.id, projectId })).toMatchObject({ projectId: null });
    expect(await mine(afia)).toEqual([]);
  });

  it('go one level deep, and cannot be moved to another task', async () => {
    const parent = await add(ama); const part = await add(ama, { parentId: parent.id });
    expect((await call(ama, 'POST tasks', {}, { title: 'Deeper', parentId: part.id })).status).toBe(400);
    expect((await edit(ama, part, { parentId: null })).status).toBe(400);
  });

  it('must be done before their task is', async () => {
    const parent = await add(ama); const part = await add(ama, { parentId: parent.id });
    const refused = await edit(ama, parent, { status: 'done' });
    expect([refused.status, refused.body.error.message]).toEqual([409, 'Finish its subtasks first. 1 still open.']);
    expect((await edit(ama, parent, { status: 'blocked' })).status).toBe(200);
    await edit(ama, part, { status: 'done' });
    expect((await edit(ama, parent, { status: 'done' })).body.data.status).toBe('done');
  });

  it('are deleted with their task, comments too', async () => {
    const parent = await add(ama, { projectId }); const part = await add(afia, { parentId: parent.id }); await add(ama, { title: 'Other', projectId });
    await ok('POST tasks/[id]/comments', { as: afia.cookie, params: { id: part.id }, body: { body: 'Started' } });
    expect((await call(ama, 'DELETE tasks/[id]', { id: parent.id })).status).toBe(200);
    expect((await board()).map(({ title }) => title)).toEqual(['Other']);
    expect((await row('select count(*)::int as total from task_comments')).total).toBe(0);
  });
});

describe('the next date of a repeating task', () => {
  const next = (repeat, dueAt, now, repeatDay = new Date(dueAt).getUTCDate()) => server.nextDue({ dueAt: new Date(`${dueAt}:00Z`), repeat, repeatDay }, new Date(`${now}:00Z`)).toISOString().slice(0, 16);
  it.each([
    ['is a day later, even when done early', 'daily', '2027-01-05T17:00', '2027-01-04T09:00', '2027-01-06T17:00'],
    ['skips days that were missed', 'daily', '2027-01-05T17:00', '2027-01-09T18:00', '2027-01-10T17:00'],
    ['can still be today when done late', 'daily', '2027-01-05T17:00', '2027-01-09T09:00', '2027-01-09T17:00'],
    ['is never the moment it was done', 'daily', '2027-01-05T17:00', '2027-01-06T17:00', '2027-01-07T17:00'],
    ['goes from Friday to Monday', 'weekdays', '2027-01-08T08:00', '2027-01-08T07:00', '2027-01-11T08:00'],
    ['is Monday when a weekday task is done at the weekend', 'weekdays', '2027-01-06T08:00', '2027-01-09T07:00', '2027-01-11T08:00'],
    ['keeps its weekday', 'weekly', '2027-01-05T17:00', '2027-01-20T09:00', '2027-01-26T17:00'],
    ['keeps its day of the month', 'monthly', '2027-11-15T17:00', '2027-11-15T09:00', '2027-12-15T17:00'],
    ['crosses the year', 'monthly', '2026-12-15T17:00', '2026-12-31T09:00', '2027-01-15T17:00'],
    ['is the last day of a shorter month', 'monthly', '2027-01-31T17:00', '2027-01-31T09:00', '2027-02-28T17:00'],
    ['returns to the 31st after a shorter month', 'monthly', '2027-02-28T17:00', '2027-02-28T09:00', '2027-03-31T17:00', 31],
    ['knows leap years', 'monthly', '2028-01-30T17:00', '2028-01-30T09:00', '2028-02-29T17:00']
  ])('%s', (name, repeat, dueAt, now, expected, repeatDay) => expect(next(repeat, dueAt, now, repeatDay)).toBe(expected));
  it('is quick to find after centuries', () => { const start = performance.now(); for (const repeat of ['daily', 'weekdays', 'weekly', 'monthly']) next(repeat, '0001-01-01T00:00', '2027-01-01T00:00'); expect(performance.now() - start).toBeLessThan(100); });
});

describe('repeating tasks', () => {
  it('come back once with their subtasks when finished', async () => {
    const dueAt = ahead(1); const nextDueAt = new Date(Date.parse(dueAt) + 7 * 86_400_000).toISOString();
    const task = await add(ama, { projectId, assigneeId: afia.userId, description: 'All bays', priority: 'high', dueAt, repeat: 'weekly' });
    const first = await add(ama, { title: 'Count beds', parentId: task.id, assigneeId: afia.userId, dueAt: ahead(0.5) });
    await add(ama, { title: 'Report', parentId: task.id });
    await pg.query("update tasks set status = 'done' where parent_id = $1", [task.id]);
    const { body } = await edit(afia, task, { status: 'done' });
    expect(body.data).toMatchObject({ id: task.id, status: 'done', repeat: null, nextDueAt });

    const added = (await board()).filter(({ id, parent_id: parent }) => ![id, parent].includes(task.id)); const next = added.find(({ parent_id: parent }) => !parent);
    expect(added).toHaveLength(3);
    expect(next).toMatchObject({ title: 'Ward round', description: 'All bays', priority: 'high', status: 'todo', repeat: 'weekly', project_id: projectId, assignee_id: afia.userId, created_by: ama.userId, due_at: new Date(nextDueAt) });
    expect(added.filter(({ parent_id: parent }) => parent === next.id)).toMatchObject([
      { title: 'Count beds', status: 'todo', assignee_id: afia.userId, due_at: new Date(Date.parse(first.dueAt) + 7 * 86_400_000) }, { title: 'Report', status: 'todo', assignee_id: null, due_at: null }]);
    // Reopening and finishing the old one again adds nothing more.
    await edit(afia, task, { status: 'todo' }); expect((await edit(afia, task, { status: 'done' })).body.data.nextDueAt).toBeUndefined();
    expect(await board()).toHaveLength(6);
  });

  it('come back once when two people finish them at the same moment', async () => {
    const task = await add(ama, { projectId, dueAt: ahead(1), repeat: 'daily' }); await add(ama, { title: 'Part', parentId: task.id });
    const { db } = await import('../src/db/client'); const { eq } = await import('drizzle-orm'); const { tasks } = await import('../src/db/schema');
    const finish = () => db.batch([db.update(tasks).set({ status: 'done' }).where(eq(tasks.id, task.id)), ...server.repeatTask({ id: task.id, dueAt: new Date(task.dueAt) }, new Date(ahead(2)))]);
    await finish(); await finish(); // both had read it before either saved
    expect((await board()).map(({ title, status, repeat }) => [title, status, repeat]).sort()).toEqual([['Part', 'todo', null], ['Part', 'todo', null], ['Ward round', 'done', null], ['Ward round', 'todo', 'daily']]);
  });

  it('use the changes saved with the finish', async () => {
    const task = await add(ama, { dueAt: ahead(1), repeat: 'daily' });
    const { body } = await edit(ama, task, { status: 'done', title: 'Night round', dueAt: ahead(3) });
    expect(Math.round((Date.parse(body.data.nextDueAt) - Date.now()) / 86_400_000)).toBe(4);
    expect((await board()).map(({ title }) => title)).toEqual(['Night round', 'Night round']);
  });

  it('stop when repeating is turned off', async () => {
    const task = await add(ama, { dueAt: ahead(1), repeat: 'daily' });
    await edit(ama, task, { repeat: null, dueAt: null }); await edit(ama, task, { status: 'done' });
    expect(await board()).toHaveLength(1);
  });

  it('need a due date, and cannot be subtasks', async () => {
    const message = async (request) => { const { status, body } = await request; expect(status).toBe(400); return body.error.message; };
    expect(await message(call(ama, 'POST tasks', {}, { title: 'Round', repeat: 'daily' }))).toBe('A repeating task needs a due date');
    expect(await message(call(ama, 'POST tasks', {}, { title: 'Round', repeat: 'hourly', dueAt: ahead(1) }))).toMatch(/^repeat: /);
    const task = await add(ama, { dueAt: ahead(1), repeat: 'daily' });
    expect(await message(edit(ama, task, { dueAt: null }))).toBe('A repeating task needs a due date');
    const wrong = 'A subtask repeats with the task it belongs to, not on its own';
    expect(await message(call(ama, 'POST tasks', {}, { title: 'Part', parentId: task.id, repeat: 'daily', dueAt: ahead(1) }))).toBe(wrong);
    expect(await message(edit(ama, await add(ama, { parentId: task.id, dueAt: ahead(1) }), { repeat: 'daily' }))).toBe(wrong);
  });

  it('remember the day of the month until the date is changed', async () => {
    const day = async ({ id }) => (await row('select repeat_day from tasks where id = $1', [id])).repeat_day;
    const task = await add(ama, { dueAt: '2027-01-31T17:00:00Z', repeat: 'monthly' }); expect(await day(task)).toBe(31);
    await pg.query("update tasks set due_at = '2027-02-28T17:00:00Z' where id = $1", [task.id]); // as the next one would be
    await edit(ama, task, { title: 'Stock check', dueAt: '2027-02-28T17:00:00Z', repeat: 'monthly' }); expect(await day(task)).toBe(31);
    await edit(ama, task, { dueAt: '2027-02-12T17:00:00Z' }); expect(await day(task)).toBe(12);
  });
});
