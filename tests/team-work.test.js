import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { api, hire, ok, pg, row, startDatabase } from './api-harness';

const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';
let admin; let staff; let ama; let afia; let esi; // Esi is never in Ama's project
beforeAll(async () => { ({ admin, staff } = await startDatabase()); ama = await hire('Ama'); afia = await hire('Afia'); esi = await hire('Esi'); }, 60_000);

const call = (person, target, params, body) => api(target, { as: person.cookie, params, body });
const status = async (...args) => (await call(...args)).status;
const get = (person, target, params) => ok(target, { as: person.cookie, params });
const news = async (person) => (await get(person, 'GET notifications')).items.map(({ title }) => title);

describe('projects', () => {
  let params;
  const add = (person, ...people) => call(person, 'POST projects/[id]/members', params, { employeeIds: people.map(({ id }) => id) });
  const remove = (person, target) => call(person, 'DELETE projects/[id]/members/[userId]', { ...params, userId: target.userId });
  const give = async (person, values = {}) => ok('POST tasks', { as: person.cookie, body: { title: 'Restock ward', projectId: params.id, ...values } });
  const edit = (person, task, values) => call(person, 'PATCH tasks/[id]', { id: task.id }, values);
  const board = (person) => get(person, 'GET projects/[id]/tasks', params);
  const mine = async (person) => (await get(person, 'GET tasks')).map(({ title }) => title);

  beforeEach(async () => {
    for (const table of ['notifications', 'task_comments', 'tasks', 'project_members', 'projects']) await pg.query(`delete from ${table}`);
    params = { id: (await ok('POST projects', { as: ama.cookie, body: { name: 'Theatre refit', description: 'Before March' } })).id };
    expect((await add(ama, afia)).body.data).toEqual({ added: 1 });
  });

  it('shares its tasks with its members, counts them, and tells the person who gets one', async () => {
    const task = await give(ama, { title: 'Order lights', assigneeId: afia.userId, dueAt: '2020-01-05T09:00:00Z', priority: 'high' });
    expect(task).toMatchObject({ assigneeId: afia.userId, assigneeName: 'Afia', projectName: 'Theatre refit', createdBy: ama.userId, comments: 0 });
    await give(afia, { title: 'Paint' });
    expect((await board(ama)).map(({ title, assigneeName }) => [title, assigneeName])).toEqual([['Paint', null], ['Order lights', 'Afia']]);
    expect(await get(afia, 'GET projects')).toMatchObject([{ name: 'Theatre refit', ownerId: ama.userId, members: 2, open: 2, overdue: 1 }]);
    expect(await mine(afia)).toEqual(['Order lights']);
    expect(await mine(ama)).toEqual([]);
    expect((await get(afia, 'GET notifications')).items).toMatchObject([{ title: 'Ama gave you a task', body: 'Order lights', href: `/projects/${params.id}?task=${task.id}` }, { title: 'Added to Theatre refit', href: `/projects/${params.id}` }]);
  });

  it('is closed to everyone outside it, administrators included', async () => {
    const task = await give(ama); const id = { id: task.id };
    for (const outsider of [esi, admin]) {
      expect(await get(outsider, 'GET projects')).toEqual([]);
      for (const target of ['GET projects/[id]/tasks', 'GET projects/[id]/members']) expect(await status(outsider, target, params), target).toBe(404);
      expect(await status(outsider, 'PATCH projects/[id]', params, { name: 'Mine now' })).toBe(404);
      expect((await add(outsider, esi)).status).toBe(404);
      expect((await remove(outsider, afia)).status).toBe(404);
      expect(await status(outsider, 'POST tasks', {}, { title: 'Sneak in', projectId: params.id })).toBe(404);
      expect(await status(outsider, 'PATCH tasks/[id]', id, { status: 'done' })).toBe(404);
      expect(await status(outsider, 'DELETE tasks/[id]', id)).toBe(404);
      expect(await status(outsider, 'GET tasks/[id]/comments', id)).toBe(404);
      expect(await status(outsider, 'POST tasks/[id]/comments', id, { body: 'Hello' })).toBe(404);
    }
    expect(await board(ama)).toMatchObject([{ title: 'Restock ward', status: 'todo', comments: 0 }]);
  });

  it('lets only its owner change it or its people', async () => {
    expect((await add(afia, esi)).status).toBe(403);
    expect((await remove(afia, ama)).status).toBe(403);
    expect(await status(afia, 'PATCH projects/[id]', params, { name: 'Afia’s project' })).toBe(403);
    expect((await call(ama, 'PATCH projects/[id]', params, { name: 'Theatre 2', description: null })).body.data).toMatchObject({ name: 'Theatre 2', description: null });
    expect(await status(ama, 'PATCH projects/[id]', params, { ownerId: afia.userId })).toBe(400);
    expect((await remove(ama, ama)).status).toBe(409);
    expect((await remove(ama, esi)).status).toBe(404);
    expect((await add(ama, { id: UNKNOWN_ID })).status).toBe(400);
  });

  it('needs the staff directory to add people', async () => {
    const own = await ok('POST projects', { as: staff.cookie, body: { name: 'Staff project' } });
    expect(await status(staff, 'POST projects/[id]/members', { id: own.id }, { employeeIds: [esi.id] })).toBe(403);
  });

  it('gives tasks only to active members', async () => {
    expect((await call(ama, 'POST tasks', {}, { title: 'For Esi', projectId: params.id, assigneeId: esi.userId })).body.error.message).toBe('Add this person to the project before giving them a task');
    const task = await give(ama);
    expect((await edit(ama, task, { assigneeId: esi.userId })).status).toBe(400);
    await add(ama, esi);
    await pg.query('update users set active = false where id = $1', [esi.userId]);
    expect((await edit(ama, task, { assigneeId: esi.userId })).status).toBe(400);
    expect((await get(ama, 'GET projects/[id]/members', params)).map(({ name, role }) => [name, role])).toEqual([['Afia', 'member'], ['Ama', 'admin']]);
    await pg.query('update users set active = true where id = $1', [esi.userId]);
    expect((await edit(ama, task, { assigneeId: esi.userId })).body.data).toMatchObject({ assigneeName: 'Esi' });
    expect((await edit(afia, task, { assigneeId: null })).body.data).toMatchObject({ assigneeId: null, assigneeName: null });
  });

  it('edits only what was sent, and tells the right people once', async () => {
    const task = await give(ama, { description: 'Two boxes', dueAt: '2027-01-05T09:00:00Z' });
    expect((await edit(afia, task, { title: 'Restock theatre', assigneeId: afia.userId })).body.data).toMatchObject({ title: 'Restock theatre', description: 'Two boxes', status: 'todo', dueAt: '2027-01-05T09:00:00.000Z' });
    expect((await edit(afia, task, { dueAt: null, description: null })).body.data).toMatchObject({ dueAt: null, description: null, assigneeName: 'Afia' });
    await edit(afia, task, { status: 'done' }); await edit(afia, task, { status: 'done' });
    expect(await news(ama)).toEqual(['Afia finished a task']);
    expect(await news(afia)).toEqual(['Added to Theatre refit']); // taking a task yourself is not news
    await edit(ama, task, { assigneeId: afia.userId });
    expect(await news(afia)).toEqual(['Added to Theatre refit']); // already theirs
    expect((await edit(ama, task, {})).status).toBe(400);
    expect((await edit(ama, task, { createdBy: afia.userId })).status).toBe(400);
  });

  it('tells the other people on a task about a comment', async () => {
    const task = await give(ama, { assigneeId: afia.userId });
    await pg.query('delete from notifications');
    expect((await call(afia, 'POST tasks/[id]/comments', { id: task.id }, { body: ' Boxes are late ' })).body.data).toMatchObject({ body: 'Boxes are late', authorName: 'Afia' });
    expect((await get(ama, 'GET notifications')).items).toMatchObject([{ title: 'Afia commented on Restock ward', body: 'Boxes are late', href: `/projects/${params.id}?task=${task.id}` }]);
    expect(await news(afia)).toEqual([]);
    expect((await board(ama))[0].comments).toBe(1);
  });

  it('keeps the work when someone leaves, but closes the door behind them', async () => {
    const task = await give(ama, { title: 'Order lights', assigneeId: afia.userId });
    expect((await remove(ama, afia)).status).toBe(200);
    expect(await board(ama)).toMatchObject([{ title: 'Order lights', assigneeId: null }]);
    expect(await mine(afia)).toEqual([]);
    expect(await status(afia, 'GET projects/[id]/tasks', params)).toBe(404);
    expect((await edit(afia, task, { status: 'done' })).status).toBe(404);
    // Someone who added a task and then left hears nothing more about it.
    await add(ama, afia); const theirs = await give(afia, { title: 'Paint' });
    expect((await remove(afia, afia)).status).toBe(200);
    await pg.query('delete from notifications');
    await edit(ama, theirs, { status: 'done' }); await call(ama, 'POST tasks/[id]/comments', { id: theirs.id }, { body: 'Done' });
    expect(await news(afia)).toEqual([]);
    expect(await status(afia, 'GET tasks/[id]/comments', { id: theirs.id })).toBe(404);
  });

  it('lets the person who added a task, or the project owner, delete it with its comments', async () => {
    await add(ama, esi);
    const task = await give(afia); const id = { id: task.id };
    await call(ama, 'POST tasks/[id]/comments', id, { body: 'Why?' });
    expect(await status(esi, 'DELETE tasks/[id]', id)).toBe(403);
    expect(await status(ama, 'DELETE tasks/[id]', id)).toBe(200);
    expect(await status(afia, 'DELETE tasks/[id]', { id: (await give(afia)).id })).toBe(200);
    expect(await board(ama)).toEqual([]);
    expect((await row("select count(*)::int as total from audit_logs where action = 'task.deleted' and actor_user_id = $1", [ama.userId])).total).toBe(1);
  });

  it('takes the tasks of an archived project off everyone’s list until it is restored', async () => {
    await give(ama, { assigneeId: afia.userId });
    await call(ama, 'PATCH projects/[id]', params, { status: 'archived' });
    expect(await mine(afia)).toEqual([]);
    expect(await get(afia, 'GET projects')).toMatchObject([{ status: 'archived' }]);
    await call(ama, 'PATCH projects/[id]', params, { status: 'active' });
    expect(await mine(afia)).toEqual(['Restock ward']);
  });
});

describe('private tasks', () => {
  it('can be edited and deleted by their owner, and never handed to anyone', async () => {
    expect((await call(ama, 'POST tasks', {}, { title: 'Mine', assigneeId: afia.userId })).body.error.message).toBe('Only a task in a project can be given to someone else');
    const { id } = await ok('POST tasks', { as: ama.cookie, body: { title: 'Mine' } });
    expect(await status(ama, 'PATCH tasks/[id]', { id }, { assigneeId: afia.userId })).toBe(400);
    expect(await status(ama, 'PATCH tasks/[id]', { id }, { assigneeId: null })).toBe(400);
    expect((await call(ama, 'PATCH tasks/[id]', { id }, { title: 'Still mine' })).body.data).toMatchObject({ title: 'Still mine', assigneeId: ama.userId, projectName: null });
    expect(await status(afia, 'DELETE tasks/[id]', { id })).toBe(404);
    expect(await status(ama, 'DELETE tasks/[id]', { id })).toBe(200);
    expect((await row('select count(*)::int as total from audit_logs where entity_id = $1', [id])).total).toBe(0);
  });
});

describe('direct messages', () => {
  const open = (from, to) => call(from, 'POST channels/direct', {}, { employeeId: to.id });
  const conversations = async (person) => (await get(person, 'GET channels')).filter(({ channel }) => channel.channelType === 'direct');

  it('opens the same private conversation from either side, named after the other person', async () => {
    const { body: { data: { id } } } = await open(ama, afia);
    expect((await open(afia, ama)).body.data).toEqual({ id });
    expect((await Promise.all([open(ama, esi), open(ama, esi)])).map(({ body }) => body.data.id)).toEqual(Array(2).fill((await open(ama, esi)).body.data.id));
    await call(ama, 'POST channels/[channelId]/messages', { channelId: id }, { body: 'Can you cover me?' });
    expect((await conversations(afia))).toMatchObject([{ channel: { id, name: 'Ama' }, unread: 1, members: 2, ended: false, lastMessage: { body: 'Can you cover me?' } }]);
    expect((await conversations(ama)).map(({ channel }) => channel.name).sort()).toEqual(['Afia', 'Esi']);
  });

  it('stays between the two of them', async () => {
    const { body: { data: { id: channelId } } } = await open(ama, afia); const params = { channelId };
    for (const outsider of [esi, admin]) {
      for (const target of ['GET channels/[channelId]/messages', 'GET channels/[channelId]/members']) expect(await status(outsider, target, params), target).toBe(403);
      expect(await status(outsider, 'POST channels/[channelId]/messages', params, { body: 'Hello' })).toBe(403);
    }
    for (const person of [ama, afia]) {
      expect(await status(person, 'POST channels/[channelId]/members', params, { employeeIds: [esi.id] })).toBe(403);
      for (const { userId } of [ama, afia]) expect([403, 409]).toContain(await status(person, 'DELETE channels/[channelId]/members/[userId]', { ...params, userId }));
    }
    expect((await get(ama, 'GET channels/[channelId]/members', params))).toHaveLength(2);
    expect(await status(ama, 'POST channels', {}, { name: 'Fake', channelType: 'direct' })).toBe(400);
  });

  it('refuses yourself, unknown people and people who have left', async () => {
    expect((await open(ama, ama)).status).toBe(400);
    expect((await open(ama, { id: UNKNOWN_ID })).status).toBe(400);
    expect((await open(staff, { id: ama.id })).status).toBe(403); // no directory access
    await open(ama, esi);
    await pg.query('update users set active = false where id = $1', [esi.userId]);
    expect((await open(ama, esi)).status).toBe(400);
    expect((await conversations(ama)).find(({ channel }) => channel.name === 'Esi').ended).toBe(true);
    await pg.query('update users set active = true where id = $1', [esi.userId]);
  });
});
