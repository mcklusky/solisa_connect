import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ADMIN, api, ok, pg, row, signIn, startDatabase } from './api-harness';

let admin; let adminEmployeeId; let roles;
const NEW_PASSWORD = 'a-password-of-my-own';
const status = async (...request) => (await api(...request)).status;

// Creates an account the way an administrator does, then completes the forced password change.
let counter = 0;
async function hire(roleNames, as = admin) {
  counter += 1;
  const email = `person${counter}@solis.test`;
  const { id, temporaryPassword } = await ok('POST employees', { as, body: { name: `Person ${counter}`, email, employeeNumber: `P-${counter}`, jobTitle: 'Nurse', ...(roleNames && { roles: roleNames }) } });
  const { cookie, id: userId } = await signIn({ email, password: temporaryPassword });
  await ok('POST employees/me/password', { as: cookie, body: { currentPassword: temporaryPassword, newPassword: NEW_PASSWORD } });
  return { id, userId, email, cookie, params: { id } };
}

beforeAll(async () => {
  ({ admin: { cookie: admin } } = await startDatabase());
  adminEmployeeId = (await row("select id from employees where employee_number = 'ADMIN-001'")).id;
  roles = Object.fromEntries((await ok('GET roles', { as: admin })).roles.map((role) => [role.name, role]));
}, 60_000);

describe('creating accounts', () => {
  it('issues a temporary password that only works for choosing a new one', async () => {
    const { id, temporaryPassword } = await ok('POST employees', { as: admin, body: { name: 'Ama Mensah', email: ' Ama@Solis.TEST ', employeeNumber: 'EMP-100', jobTitle: 'Nurse', joinedAt: '2027-01-04' } });
    const { cookie } = await signIn({ email: 'ama@solis.test', password: temporaryPassword });

    const blocked = await api('GET announcements', { as: cookie });
    expect(blocked).toMatchObject({ status: 403, body: { error: { code: 'PASSWORD_CHANGE_REQUIRED' } } });
    expect(await ok('GET employees/me', { as: cookie })).toMatchObject({ name: 'Ama Mensah', mustChangePassword: true });

    const change = (body) => status('POST employees/me/password', { as: cookie, body });
    expect(await change({ currentPassword: 'wrong', newPassword: NEW_PASSWORD })).toBe(400);
    expect(await change({ currentPassword: temporaryPassword, newPassword: 'short' })).toBe(400);
    expect(await change({ currentPassword: temporaryPassword, newPassword: temporaryPassword })).toBe(400);
    expect(await change({ currentPassword: temporaryPassword, newPassword: NEW_PASSWORD })).toBe(200);

    expect(await status('GET announcements', { as: cookie })).toBe(200);
    expect(await signIn({ email: 'ama@solis.test', password: temporaryPassword })).toBeNull();
    expect((await ok('GET employees', { as: admin })).find((person) => person.id === id)).toMatchObject({ email: 'ama@solis.test', roles: ['EMPLOYEE'], active: true });
  });

  it('reports a duplicate and leaves nothing half-created', async () => {
    const body = { name: 'First Person', email: 'first@solis.test', employeeNumber: 'DUP-1', jobTitle: 'Porter' };
    await ok('POST employees', { as: admin, body });
    expect(await api('POST employees', { as: admin, body: { ...body, employeeNumber: 'DUP-2' } })).toMatchObject({ status: 409, body: { error: { message: 'email is already in use' } } });
    // The user row is inserted before the employee number clashes, so this proves the rollback.
    expect(await api('POST employees', { as: admin, body: { ...body, email: 'second@solis.test' } })).toMatchObject({ status: 409, body: { error: { message: 'employee number is already in use' } } });
    expect(await row("select count(*)::int as total from users where email = 'second@solis.test'")).toEqual({ total: 0 });
  });

  it('rejects unknown roles and departments', async () => {
    const body = { name: 'Some Person', email: 'some@solis.test', employeeNumber: 'BAD-1', jobTitle: 'Porter' };
    expect(await status('POST employees', { as: admin, body: { ...body, roles: ['OWNER'] } })).toBe(400);
    expect(await status('POST employees', { as: admin, body: { ...body, departmentId: '99999999-9999-4999-8999-999999999999' } })).toBe(400);
  });
});

describe('changing accounts', () => {
  it('applies role changes to someone who is already signed in', async () => {
    const person = await hire();
    expect(await status('GET office-networks', { as: person.cookie })).toBe(403);
    await ok('PATCH employees/[id]', { as: admin, params: person.params, body: { roles: ['IT_ADMINISTRATOR'] } });
    expect(await status('GET office-networks', { as: person.cookie })).toBe(200);
    const log = (await ok('GET audit-logs', { as: admin })).find((entry) => entry.action === 'employee.updated' && entry.entityId === person.id);
    expect(JSON.parse(log.metadata)).toMatchObject({ roles: ['IT_ADMINISTRATOR'], previousRoles: ['EMPLOYEE'] });
  });

  it('cuts off a deactivated employee at once, and restores them', async () => {
    const person = await hire(); const colleague = await hire();
    await ok('PATCH employees/[id]', { as: admin, params: person.params, body: { active: false } });
    expect(await status('GET tasks', { as: person.cookie })).toBe(401);
    expect(await signIn({ email: person.email, password: NEW_PASSWORD })).toBeNull();
    expect((await ok('GET employees', { as: colleague.cookie })).map((item) => item.id)).not.toContain(person.id);
    await ok('PATCH employees/[id]', { as: admin, params: person.params, body: { active: true } });
    expect(await status('GET tasks', { as: person.cookie })).toBe(200);
  });

  it('edits details without touching the rest', async () => {
    const person = await hire();
    await ok('PATCH employees/[id]', { as: admin, params: person.params, body: { jobTitle: 'Charge nurse' } });
    expect((await ok('GET employees', { as: admin })).find((item) => item.id === person.id)).toMatchObject({ jobTitle: 'Charge nurse', email: person.email, roles: ['EMPLOYEE'], active: true });
    expect(await status('PATCH employees/[id]', { as: admin, params: { id: '99999999-9999-4999-8999-999999999999' }, body: { jobTitle: 'Nobody' } })).toBe(404);
  });

  it('locks existing sessions out after a password reset', async () => {
    const person = await hire();
    const { temporaryPassword } = await ok('POST employees/[id]/reset-password', { as: admin, params: person.params });
    expect(await status('GET tasks', { as: person.cookie })).toBe(403);
    expect(await signIn({ email: person.email, password: NEW_PASSWORD })).toBeNull();
    expect(await signIn({ email: person.email, password: temporaryPassword })).not.toBeNull();
  });

  it('never strands the system without an administrator', async () => {
    const params = { id: adminEmployeeId };
    expect(await status('PATCH employees/[id]', { as: admin, params, body: { active: false } })).toBe(409);
    expect(await status('PATCH employees/[id]', { as: admin, params, body: { roles: ['EMPLOYEE'] } })).toBe(409);
    expect(await status('POST employees/[id]/reset-password', { as: admin, params })).toBe(409);
    expect(await status('PATCH employees/[id]', { as: admin, params, body: { jobTitle: 'Head of systems' } })).toBe(200);
  });
});

describe('HR administrators cannot gain access they lack', () => {
  let hr; let manager;
  beforeAll(async () => { hr = await hire(['HR_ADMINISTRATOR']); manager = await hire(['MANAGEMENT']); });

  it('can hire, edit and reset ordinary employees', async () => {
    const person = await hire(undefined, hr.cookie);
    await ok('PATCH employees/[id]', { as: hr.cookie, params: person.params, body: { active: false } });
    await ok('POST employees/[id]/reset-password', { as: hr.cookie, params: person.params });
  });
  it('cannot assign roles, including to themselves', async () => {
    expect(await status('GET roles', { as: hr.cookie })).toBe(403);
    expect(await status('PATCH employees/[id]', { as: hr.cookie, params: hr.params, body: { roles: ['SUPER_ADMINISTRATOR'] } })).toBe(403);
    expect(await status('POST employees', { as: hr.cookie, body: { name: 'Sneaky Hire', email: 'sneaky@solis.test', employeeNumber: 'S-1', jobTitle: 'Admin', roles: ['SUPER_ADMINISTRATOR'] } })).toBe(403);
  });
  it('cannot take over or edit an administrator', async () => {
    const params = { id: adminEmployeeId };
    expect(await status('POST employees/[id]/reset-password', { as: hr.cookie, params })).toBe(403);
    expect(await status('PATCH employees/[id]', { as: hr.cookie, params, body: { active: false } })).toBe(403);
  });
  it('cannot reset the password of someone with access they lack', async () => expect(await status('POST employees/[id]/reset-password', { as: hr.cookie, params: manager.params })).toBe(403));
});

describe('roles', () => {
  it('gives every seeded role a working starting point', async () => {
    expect(roles.SUPER_ADMINISTRATOR.permissions).toHaveLength(11);
    expect(roles.EMPLOYEE.permissions.sort()).toEqual(['announcements.read', 'attendance.read', 'attendance.write', 'departments.read', 'employees.read']);
    for (const role of Object.values(roles)) if (role.name !== 'SUPER_ADMINISTRATOR') expect(role.permissions, role.name).not.toContain('roles.manage');
  });

  it('applies permission changes at once and keeps them when re-seeded', async () => {
    const supervisor = await hire(['SUPERVISOR']);
    const params = { id: roles.SUPERVISOR.id };
    expect(await status('GET employees', { as: supervisor.cookie })).toBe(200);
    await ok('PUT roles/[id]', { as: admin, params, body: { permissions: ['attendance.write'] } });
    expect(await status('GET employees', { as: supervisor.cookie })).toBe(403);

    vi.resetModules();
    await import('../src/db/seed.mjs');
    expect((await ok('GET roles', { as: admin })).roles.find((role) => role.name === 'SUPERVISOR').permissions).toEqual(['attendance.write']);

    await ok('PUT roles/[id]', { as: admin, params, body: { permissions: [] } });
    expect((await ok('GET roles', { as: admin })).roles.find((role) => role.name === 'SUPERVISOR').permissions).toEqual([]);
  });

  it('keeps super administrators at full access and rejects unknown permissions', async () => {
    expect(await status('PUT roles/[id]', { as: admin, params: { id: roles.SUPER_ADMINISTRATOR.id }, body: { permissions: [] } })).toBe(409);
    expect(await status('PUT roles/[id]', { as: admin, params: { id: roles.EMPLOYEE.id }, body: { permissions: ['everything'] } })).toBe(400);
  });
});

describe('announcement audiences', () => {
  it('shows restricted announcements only to their audience', async () => {
    const readers = { hr: await hire(['HR_ADMINISTRATOR']), management: await hire(['MANAGEMENT']), nurse: await hire() };
    const ids = {};
    for (const audience of ['company', 'hr', 'management', 'department']) ({ id: ids[audience] } = await ok('POST announcements', { as: admin, body: { title: `For ${audience}`, body: 'Details inside', audience } }));
    const seenBy = async (as) => (await ok('GET announcements', { as })).map((item) => item.audience).sort();
    expect(await seenBy(readers.nurse.cookie)).toEqual(['company']);
    expect(await seenBy(readers.hr.cookie)).toEqual(['company', 'hr']);
    expect(await seenBy(readers.management.cookie)).toEqual(['company', 'management']);
    expect(await seenBy(admin)).toEqual(['company', 'department', 'hr', 'management']);
    expect(await status('POST announcements/[id]/acknowledge', { as: readers.nurse.cookie, params: { id: ids.hr } })).toBe(404);
    expect(await status('POST announcements/[id]/acknowledge', { as: readers.nurse.cookie, params: { id: ids.company } })).toBe(200);
  });
});

it('never returns or logs a password hash', async () => {
  for (const target of ['GET employees', 'GET employees/me', 'GET audit-logs']) expect(JSON.stringify(await ok(target, { as: admin }))).not.toMatch(/\$2[aby]\$|passwordHash/);
  expect((await pg.query("select 1 from audit_logs where metadata ilike '%password%'")).rows).toEqual([]);
  expect(await signIn(ADMIN)).not.toBeNull();
});
