import { beforeAll, describe, expect, it, vi } from 'vitest';
import { api, ok, pg, row, startDatabase } from './api-harness';

let admin; let staff; let adminId; let staffId; let staffEmployeeId;
const status = async (...args) => (await api(...args)).status;
beforeAll(async () => {
  ({ admin: { id: adminId, cookie: admin }, staff: { id: staffId, cookie: staff } } = await startDatabase());
  staffEmployeeId = (await row('select id from employees where user_id = $1', [staffId])).id;
}, 60_000);
const giveStaffRole = (name) => pg.query('insert into employee_roles select $1, id from roles where name = $2 on conflict do nothing', [staffEmployeeId, name]);

describe('channels', () => {
  let params; let channelId;
  beforeAll(async () => { channelId = (await ok('POST channels', { as: admin, body: { name: 'Theatre' } })).id; params = { channelId }; });
  const list = async (as) => (await ok('GET channels', { as })).find((item) => item.channel.id === channelId);
  const send = (as, body) => ok('POST channels/[channelId]/messages', { as, params, body: { body } });

  it('lets only a channel administrator add people, and tells them', async () => {
    const body = { employeeIds: [staffEmployeeId] };
    await send(admin, 'Before you joined');
    expect(await status('POST channels/[channelId]/members', { as: staff, params, body })).toBe(403);
    expect(await ok('POST channels/[channelId]/members', { as: admin, params, body })).toEqual({ added: 1 });
    expect(await ok('POST channels/[channelId]/members', { as: admin, params, body })).toEqual({ added: 0 });
    expect((await api('POST channels/[channelId]/members', { as: staff, params, body })).body.error.message).toBe('Only a channel administrator can add people');
    expect((await ok('GET channels/[channelId]/members', { as: staff, params })).map(({ name, role }) => [name, role])).toEqual([['Test Admin', 'admin'], ['Test Staff', 'member']]);
    const { items } = await ok('GET notifications', { as: staff });
    expect(items).toMatchObject([{ title: 'Added to Theatre', href: `/messages?channel=${channelId}` }]);
  });

  it('refuses unknown and deactivated people', async () => {
    expect(await status('POST channels/[channelId]/members', { as: admin, params, body: { employeeIds: ['99999999-9999-4999-8999-999999999999'] } })).toBe(400);
    const { id } = await row("insert into users (email, name, active) values ('gone@solis.test', 'Gone', false) returning id");
    const gone = await row("insert into employees (user_id, employee_number, job_title) values ($1, 'GONE-1', 'Clerk') returning id", [id]);
    expect(await status('POST channels/[channelId]/members', { as: admin, params, body: { employeeIds: [gone.id] } })).toBe(400);
  });

  it('counts unread messages from other people since joining, and clears them', async () => {
    expect((await list(staff)).unread).toBe(0); // "Before you joined" is history
    await send(admin, 'First'); await send(admin, 'Second'); await send(staff, 'Reply');
    expect(await list(staff)).toMatchObject({ unread: 2, members: 2, lastMessage: { body: 'Reply', senderName: 'Test Staff' } });
    expect((await list(admin)).unread).toBe(1);
    await ok('POST channels/[channelId]/read', { as: staff, params });
    expect((await list(staff)).unread).toBe(0);
    expect((await list(admin)).unread).toBe(1);
  });

  it('names the sender and serves the newest messages, oldest first', async () => {
    await pg.query("insert into messages (channel_id, sender_id, body, created_at) select $1, $2, 'old ' || n, now() - interval '1 day' + n * interval '1 second' from generate_series(1, 110) n", [channelId, adminId]);
    const messages = await ok('GET channels/[channelId]/messages', { as: staff, params });
    expect(messages).toHaveLength(100);
    expect(messages.at(-1)).toMatchObject({ body: 'Reply', senderName: 'Test Staff' });
  });

  it('puts the most recently active channel first', async () => {
    const quiet = await ok('POST channels', { as: admin, body: { name: 'Newer but quiet' } });
    await pg.query("update communication_channels set created_at = now() - interval '1 hour' where id = $1", [quiet.id]);
    await send(admin, 'Latest');
    expect((await ok('GET channels', { as: admin })).map(({ channel }) => channel.name)).toEqual(['Theatre', 'Newer but quiet']);
  });

  it('removes access when someone is removed or leaves, but never the last administrator', async () => {
    expect(await status('DELETE channels/[channelId]/members/[userId]', { as: staff, params: { channelId, userId: adminId } })).toBe(403);
    expect(await status('DELETE channels/[channelId]/members/[userId]', { as: admin, params: { channelId, userId: adminId } })).toBe(409);
    await ok('DELETE channels/[channelId]/members/[userId]', { as: admin, params: { channelId, userId: staffId } });
    for (const target of ['GET channels/[channelId]/messages', 'GET channels/[channelId]/members', 'POST channels/[channelId]/read']) expect(await status(target, { as: staff, params, body: undefined }), target).toBe(403);
    expect(await list(staff)).toBeUndefined();
    await ok('POST channels/[channelId]/members', { as: admin, params, body: { employeeIds: [staffEmployeeId] } });
    await ok('DELETE channels/[channelId]/members/[userId]', { as: staff, params: { channelId, userId: staffId } });
    expect(await list(staff)).toBeUndefined();
  });

  it('needs the directory permission to add people', async () => {
    const own = await ok('POST channels', { as: staff, body: { name: 'Staff group' } });
    expect(await status('POST channels/[channelId]/members', { as: staff, params: { channelId: own.id }, body: { employeeIds: [staffEmployeeId] } })).toBe(403);
  });
});

describe('announcements', () => {
  const titles = async (as) => (await ok('GET notifications', { as })).items.map(({ title }) => title);

  it('notifies the people who can see an announcement, and nobody else', async () => {
    await giveStaffRole('EMPLOYEE');
    await ok('POST announcements', { as: admin, body: { title: 'For everyone', body: 'Hello' } });
    await ok('POST announcements', { as: admin, body: { title: 'For management', body: 'Hello', audience: 'management' } });
    expect(await titles(staff)).toContain('For everyone');
    expect(await titles(staff)).not.toContain('For management');
    expect(await titles(admin)).not.toContain('For everyone'); // the author already knows
    await giveStaffRole('MANAGEMENT');
    await ok('POST announcements', { as: admin, body: { title: 'For management again', body: 'Hello', audience: 'management' } });
    expect(await titles(staff)).toContain('For management again');
  });

  it('remembers acknowledgements and counts them for publishers only', async () => {
    const find = async (as) => (await ok('GET announcements', { as })).find(({ title }) => title === 'For everyone');
    const { id, acknowledgedAt, authorName } = await find(staff);
    expect([acknowledgedAt, authorName]).toEqual([null, 'Test Admin']);
    await ok('POST announcements/[id]/acknowledge', { as: staff, params: { id } });
    expect((await find(staff)).acknowledgedAt).toBeTruthy();
    expect(await find(admin)).toMatchObject({ acknowledgedAt: null, acknowledgements: 1 });
    await pg.query("delete from employee_roles where employee_id = $1 and role_id = (select id from roles where name = 'MANAGEMENT')", [staffEmployeeId]);
    expect(await find(staff)).not.toHaveProperty('acknowledgements');
  });

  it('marks every notification as read, for that person only', async () => {
    await pg.query("insert into notifications (user_id, type, title, body) values ($1, 'x', 'Admin note', 'x')", [adminId]);
    await ok('POST notifications/read-all', { as: staff });
    expect((await ok('GET notifications', { as: staff })).unread).toBe(0);
    expect((await ok('GET notifications', { as: admin })).unread).toBeGreaterThan(0);
  });
});

describe('documents', () => {
  const file = (owner) => ({ title: 'Duty rota', category: 'Rotas', storageKey: `private/${owner}/11111111-1111-4111-8111-111111111111-rota.pdf`, mimeType: 'application/pdf', sizeBytes: 10 });

  it('only registers files the same person uploaded', async () => expect(await status('POST documents', { as: staff, body: file(adminId) })).toBe(403));

  it('gives a short-lived link that always downloads', async () => {
    const { id } = await ok('POST documents', { as: staff, body: file(staffId) });
    const url = new URL((await ok('GET documents/[id]/download', { as: admin, params: { id } })).url);
    expect(url.pathname).toContain(`${staffId}/11111111`);
    expect(url.searchParams.get('response-content-disposition')).toBe('attachment; filename="rota.pdf"');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    await pg.query('update knowledge_base set active = false where id = $1', [id]);
    expect(await status('GET documents/[id]/download', { as: admin, params: { id } })).toBe(404);
    vi.stubEnv('AWS_S3_BUCKET', '');
    await pg.query('update knowledge_base set active = true where id = $1', [id]);
    expect(await status('GET documents/[id]/download', { as: admin, params: { id } })).toBe(503);
    vi.unstubAllEnvs();
  });
});

describe('reports', () => {
  const create = (fields) => api('POST report-templates', { as: admin, body: { name: 'End of day', schema: { fields } } });

  it('requires the fields the template marks as required', async () => {
    const { body: { data: template } } = await create([{ label: 'Patients seen', type: 'number', required: true }, { label: 'Notes', type: 'textarea' }]);
    const submit = (data) => api('POST reports', { as: staff, body: { templateId: template.id, reportDate: '2026-12-31', data } });
    const refused = await submit({ Notes: 'Quiet night', 'Patients seen': ' ' });
    expect([refused.status, refused.body.error.message]).toEqual([400, 'Fill in: Patients seen']);
    expect((await submit({ 'Patients seen': 0 })).status).toBe(200);
    expect(await ok('GET reports', { as: staff })).toMatchObject([{ templateName: 'End of day' }]);
  });

  it('refuses fields it could not store or draw', async () => {
    expect((await create([{ label: 'Notes', type: 'text' }, { label: 'notes', type: 'text' }])).status).toBe(400);
    expect((await create([{ label: 'Photo', type: 'file' }])).status).toBe(400);
  });
});

it('shows names instead of identifiers in departments, the audit log, comments and the profile', async () => {
  const { id: departmentId } = await ok('POST departments', { as: admin, body: { name: 'Radiology' } });
  await ok('POST departments', { as: admin, body: { name: 'Admissions' } });
  await pg.query('update employees set department_id = $1 where id = $2', [departmentId, staffEmployeeId]);
  expect((await ok('GET departments', { as: admin })).map(({ name, employees }) => [name, employees])).toEqual([['Admissions', 0], ['Radiology', 1]]);
  await ok('PATCH employees/[id]', { as: admin, params: { id: staffEmployeeId }, body: { jobTitle: 'Radiographer' } });
  expect((await ok('GET audit-logs', { as: admin }))[0]).toMatchObject({ actorName: expect.any(String), subject: 'Test Staff' });
  const { id } = await ok('POST tasks', { as: staff, body: { title: 'Restock' } });
  expect(await ok('POST tasks/[id]/comments', { as: staff, params: { id }, body: { body: 'Done' } })).toMatchObject({ authorName: 'Test Staff' });
  expect(await ok('GET tasks/[id]/comments', { as: staff, params: { id } })).toMatchObject([{ body: 'Done', authorName: 'Test Staff' }]);
  expect(await ok('GET employees/me', { as: staff })).toMatchObject({ id: staffId, roles: ['EMPLOYEE'] });
});
