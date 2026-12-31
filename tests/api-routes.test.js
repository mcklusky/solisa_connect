import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ADMIN, STAFF, api, ok, pg, routes, row, signIn, startDatabase } from './api-harness';

const OFFICE_IP = '203.0.113.10';
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

let admin; let staff; let adminId; let staffId;
beforeAll(async () => { ({ admin: { id: adminId, cookie: admin }, staff: { id: staffId, cookie: staff } } = await startDatabase()); }, 60_000);
afterEach(() => vi.unstubAllEnvs());

describe('access control', () => {
  const isPublic = (path) => path.includes('/auth/') || path.includes('/health/');
  it.each(Object.keys(routes).filter((path) => !isPublic(path)))('%s rejects signed-out requests', async (path) => {
    const methods = Object.keys(await routes[path]());
    expect(methods.length).toBeGreaterThan(0);
    for (const method of methods) expect((await api(`${method} ${path.slice('../app/api/'.length, -'/route.js'.length)}`, method === 'GET' ? {} : { body: {} })).status, method).toBe(401);
  });

  it.each(['GET administration/overview', 'GET audit-logs', 'GET departments', 'POST departments', 'GET employees', 'GET office-networks', 'POST office-networks', 'PATCH office-networks/[id]', 'GET announcements', 'POST announcements', 'POST announcements/[id]/acknowledge', 'POST attendance/check-in', 'POST attendance/check-out', 'GET attendance/history', 'POST report-templates', 'POST employees', 'PATCH employees/[id]', 'POST employees/[id]/reset-password', 'GET roles', 'PUT roles/[id]'])('%s requires a permission', async (target) => {
    expect((await api(target, { as: staff, params: { id: UNKNOWN_ID } })).status).toBe(403);
  });

  it('only signs in active users with the right password', async () => {
    expect(await signIn({ ...ADMIN, password: 'wrong' })).toBeNull();
    await pg.query('update users set active = false where id = $1', [staffId]);
    expect(await signIn(STAFF)).toBeNull();
    await pg.query('update users set active = true where id = $1', [staffId]);
  });

  it('can be seeded twice without duplicating the administrator', async () => {
    vi.resetModules();
    await import('../src/db/seed.mjs');
    expect((await row('select count(*)::int as total from users where email = $1', [ADMIN.email])).total).toBe(1);
  });

  it('reports health without a session', async () => expect(await ok('GET health')).toMatchObject({ status: 'ok' }));
});

describe('bad input', () => {
  it('names the invalid field', async () => {
    const { status, body } = await api('POST tasks', { as: staff, body: { title: 'x' } });
    expect(status).toBe(400);
    expect(body.error).toMatchObject({ code: 'REQUEST_ERROR', message: expect.stringMatching(/^title: /) });
  });
  it('rejects malformed JSON', async () => expect((await api('POST tasks', { as: staff, body: '{oops' })).status).toBe(400));
  it('rejects a malformed id', async () => expect((await api('PATCH tasks/[id]', { as: staff, params: { id: 'not-a-uuid' }, body: { status: 'done' } })).status).toBe(400));
  it('hides unexpected errors', async () => {
    const { jsonError } = await import('../src/server/http');
    const response = jsonError(new Error('password=hunter2'));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('hunter2');
  });
});

describe('tasks', () => {
  it('creates, lists, updates and comments on a task, for its owner only', async () => {
    const task = await ok('POST tasks', { as: staff, body: { title: 'Restock ward', dueAt: '2027-01-05T09:00:00Z' } });
    expect(task).toMatchObject({ createdBy: staffId, assigneeId: staffId, status: 'todo' });
    expect(await ok('GET tasks', { as: staff })).toHaveLength(1);
    expect(await ok('GET tasks', { as: admin })).toHaveLength(0);

    const params = { id: task.id };
    expect(await ok('PATCH tasks/[id]', { as: staff, params, body: { status: 'done' } })).toMatchObject({ id: task.id, status: 'done' });
    expect((await api('PATCH tasks/[id]', { as: admin, params, body: { status: 'todo' } })).status).toBe(404);

    expect(await ok('POST tasks/[id]/comments', { as: staff, params, body: { body: 'Finished' } })).toMatchObject({ taskId: task.id, authorId: staffId });
    expect(await ok('GET tasks/[id]/comments', { as: staff, params })).toHaveLength(1);
    expect((await api('GET tasks/[id]/comments', { as: admin, params })).status).toBe(404);
  });
});

describe('messaging', () => {
  it('creates a channel with its creator as admin, and keeps non-members out', async () => {
    const channel = await ok('POST channels', { as: staff, body: { name: 'Night shift' } });
    expect(channel).toMatchObject({ name: 'Night shift', createdBy: staffId });
    expect(await ok('GET channels', { as: staff })).toMatchObject([{ channel: { id: channel.id }, membership: { role: 'admin' } }]);

    const params = { channelId: channel.id };
    const message = await ok('POST channels/[channelId]/messages', { as: staff, params, body: { body: 'Hello' } });
    expect(message).toMatchObject({ channelId: channel.id, senderId: staffId });
    expect(await ok('GET channels/[channelId]/messages', { as: staff, params })).toHaveLength(1);
    expect(await ok('POST channels/[channelId]/messages/[messageId]/read', { as: staff, params: { ...params, messageId: message.id } })).toMatchObject({ messageId: message.id, userId: staffId });

    expect((await api('GET channels/[channelId]/messages', { as: admin, params })).status).toBe(403);
    expect((await api('POST channels/[channelId]/messages', { as: admin, params, body: { body: 'Hi' } })).status).toBe(403);
    expect((await api('POST channels/[channelId]/messages/[messageId]/read', { as: admin, params: { ...params, messageId: message.id } })).status).toBe(404);
  });

  it('limits realtime tokens to the user\'s own channels, without publish', async () => {
    vi.stubEnv('ABLY_API_KEY', 'app.key:secret');
    expect((await api('GET realtime/token', { as: admin })).status).toBe(403);
    const own = await ok('POST channels', { as: admin, body: { name: 'Admins' } });

    const { status, body } = await api('GET realtime/token', { as: admin });
    expect(status).toBe(200);
    // Ably reads these at the top level of the authUrl response.
    expect(body).toMatchObject({ keyName: 'app.key', clientId: adminId, mac: expect.any(String) });
    expect(JSON.parse(body.capability)).toEqual({ [`channel:${own.id}`]: ['presence', 'subscribe'] });
  });

  it('reports realtime as unavailable without a key', async () => expect((await api('GET realtime/token', { as: staff })).status).toBe(503));
});

describe('administration', () => {
  it('publishes an announcement and records who acknowledged it', async () => {
    const { id } = await ok('POST announcements', { as: admin, body: { title: 'Fire drill', body: 'Friday at 10' } });
    expect(await ok('GET announcements', { as: admin })).toMatchObject([{ id, authorUserId: adminId }]);
    for (let attempt = 0; attempt < 2; attempt += 1) expect(await ok('POST announcements/[id]/acknowledge', { as: admin, params: { id } })).toMatchObject({ announcementId: id, userId: adminId });
    expect((await api('POST announcements/[id]/acknowledge', { as: admin, params: { id: UNKNOWN_ID } })).status).toBe(404);
  });

  it('manages departments and counts them in the overview', async () => {
    await ok('POST departments', { as: admin, body: { name: 'Radiology' } });
    expect(await ok('GET departments', { as: admin })).toMatchObject([{ name: 'Radiology' }]);
    expect(await ok('GET administration/overview', { as: admin })).toEqual({ departments: 1, employees: 2 });
    expect(await ok('GET employees', { as: admin })).toHaveLength(2);
  });

  it('audits office network changes against the person who made them', async () => {
    const { id } = await ok('POST office-networks', { as: admin, body: { name: 'Annex', ipAddress: '203.0.113.99' } });
    expect(await ok('PATCH office-networks/[id]', { as: admin, params: { id }, body: { active: false } })).toMatchObject({ id, active: false });
    expect(await ok('GET office-networks', { as: admin })).toMatchObject([{ id, active: false }]);
    const logs = await ok('GET audit-logs', { as: admin });
    expect(logs.map((log) => log.action).sort()).toEqual(['office_network.created', 'office_network.status_changed']);
    for (const log of logs) expect(log).toMatchObject({ actorUserId: adminId, entityId: id });
  });
});

describe('attendance', () => {
  it('records a check-in and check-out once each, from an office network only', async () => {
    await ok('POST office-networks', { as: admin, body: { name: 'Main', ipAddress: OFFICE_IP } });
    const office = { as: admin, headers: { 'x-forwarded-for': OFFICE_IP } };
    expect((await api('POST attendance/check-in', { as: admin, headers: { 'x-forwarded-for': '198.51.100.1' } })).status).toBe(403);
    expect((await api('POST attendance/check-out', office)).status).toBe(409);
    await ok('POST attendance/check-in', office);
    expect((await api('POST attendance/check-in', office)).status).toBe(409);
    expect((await ok('POST attendance/check-out', office)).checkOutAt).toBeTruthy();
    expect((await api('POST attendance/check-out', office)).status).toBe(409);
    expect(await ok('GET attendance/history', { as: admin })).toHaveLength(1);
  });

  describe('across midnight', () => {
    afterEach(() => vi.useRealTimers());
    // Signs in at the given moment too, so the session is valid whatever the real date is.
    async function at(time, action) {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(time) });
      const { cookie } = await signIn(ADMIN);
      return api(`POST attendance/${action}`, { as: cookie, headers: { 'x-forwarded-for': OFFICE_IP } });
    }

    it('closes a night shift the next morning, on the day it started', async () => {
      const start = await at('2030-03-10T19:00:00Z', 'check-in');
      const end = await at('2030-03-11T07:05:00Z', 'check-out');
      expect(end).toMatchObject({ status: 200, body: { data: { id: start.body.data.id, workDate: '2030-03-10', checkOutAt: '2030-03-11T07:05:00.000Z' } } });
      expect((await at('2030-03-11T07:06:00Z', 'check-out')).status).toBe(409);
      expect((await at('2030-03-11T19:00:00Z', 'check-in')).status).toBe(200);
      expect((await at('2030-03-12T07:00:00Z', 'check-out')).body.data.workDate).toBe('2030-03-11');
    });

    it('allows a second shift on the same date once the first is closed', async () => {
      const first = await at('2030-03-20T00:02:00Z', 'check-in');
      expect((await at('2030-03-20T07:00:00Z', 'check-in')).status).toBe(409);
      await at('2030-03-20T08:00:00Z', 'check-out');
      const second = await at('2030-03-20T23:55:00Z', 'check-in');
      expect(second.status).toBe(200);
      await at('2030-03-21T08:01:00Z', 'check-out');

      const { cookie } = await signIn(ADMIN);
      expect((await ok('GET attendance/history', { as: cookie })).slice(0, 2)).toMatchObject([
        { id: second.body.data.id, workDate: '2030-03-20', checkInAt: '2030-03-20T23:55:00.000Z', checkOutAt: '2030-03-21T08:01:00.000Z' },
        { id: first.body.data.id, workDate: '2030-03-20', checkInAt: '2030-03-20T00:02:00.000Z', checkOutAt: '2030-03-20T08:00:00.000Z' }
      ]);
    });

    it('leaves a forgotten check-out open instead of recording an impossible shift', async () => {
      const forgotten = await at('2030-04-01T08:00:00Z', 'check-in');
      expect((await at('2030-04-02T17:00:00Z', 'check-out')).status).toBe(409);
      expect((await row('select check_out_at from attendance where id = $1', [forgotten.body.data.id])).check_out_at).toBeNull();
    });

    it('closes the newest shift when an earlier check-out was forgotten', async () => {
      await at('2030-05-01T08:00:00Z', 'check-in');
      const today = await at('2030-05-02T07:50:00Z', 'check-in');
      expect((await at('2030-05-02T07:55:00Z', 'check-out')).body.data.id).toBe(today.body.data.id);
    });
  });
});

describe('employee self-service', () => {
  it('returns the signed-in employee\'s own profile', async () => expect(await ok('GET employees/me', { as: staff })).toMatchObject({ email: STAFF.email, employeeNumber: 'EMP-001' }));

  it.each([
    ['leave', { leaveType: 'annual', startDate: '2027-02-01', endDate: '2027-02-05', reason: 'Family visit' }],
    ['helpdesk/tickets', { category: 'hardware', subject: 'Printer jam', description: 'Ward 3 printer is jammed' }]
  ])('submits to %s and lists only the submitter\'s records', async (path, body) => {
    const created = await ok(`POST ${path}`, { as: staff, body });
    expect(await ok(`GET ${path}`, { as: staff })).toMatchObject([{ id: created.id }]);
    expect(await ok(`GET ${path}`, { as: admin })).toEqual([]);
  });

  it('submits a report against an active template', async () => {
    const template = await ok('POST report-templates', { as: admin, body: { name: 'End of day', schema: { fields: [] } } });
    expect(await ok('GET report-templates', { as: staff })).toMatchObject([{ id: template.id }]);
    await ok('POST reports', { as: staff, body: { templateId: template.id, reportDate: '2027-01-02', data: { patientsSeen: 4 } } });
    expect(await ok('GET reports', { as: staff })).toMatchObject([{ templateId: template.id, submittedBy: staffId }]);
    expect(await ok('GET reports', { as: admin })).toEqual([]);
    expect((await api('POST reports', { as: staff, body: { templateId: UNKNOWN_ID, reportDate: '2027-01-02', data: {} } })).status).toBe(404);
  });

  it('presigns an upload under the user\'s own prefix and registers the document', async () => {
    const { uploadUrl, key } = await ok('POST uploads/presign', { as: staff, body: { filename: 'hand hygiene.pdf', contentType: 'application/pdf', contentLength: 2048 } });
    expect(key).toMatch(new RegExp(`^private/${staffId}/.+-hand_hygiene\\.pdf$`));
    expect(new URL(uploadUrl).host).toContain('test-bucket');
    await ok('POST documents', { as: staff, body: { title: 'Hand hygiene', category: 'policy', storageKey: key, mimeType: 'application/pdf', sizeBytes: 2048 } });
    const [document] = await ok('GET documents', { as: admin });
    expect(document).toMatchObject({ title: 'Hand hygiene' });
    expect(document).not.toHaveProperty('storageKey');
  });

  it('lists only assets assigned to the user', async () => {
    await pg.query("insert into assets (asset_tag, asset_type, assigned_to) values ('LT-1', 'laptop', $1), ('LT-2', 'laptop', null)", [staffId]);
    expect(await ok('GET assets', { as: staff })).toMatchObject([{ assetTag: 'LT-1' }]);
  });

  it('marks only the user\'s own notifications as read', async () => {
    const { id } = await row("insert into notifications (user_id, type, title, body) values ($1, 'task', 'New task', 'Check it') returning id", [staffId]);
    expect(await ok('GET notifications', { as: staff })).toMatchObject({ unread: 1, items: [{ id }] });
    expect((await api('POST notifications/[id]/read', { as: admin, params: { id } })).status).toBe(404);
    await ok('POST notifications/[id]/read', { as: staff, params: { id } });
    expect(await ok('GET notifications', { as: staff })).toMatchObject({ unread: 0 });
  });
});
