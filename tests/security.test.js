import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasPermission, requirePermission } from '../src/server/auth/authorization';
import { isAuthorizedOfficeIp, requireOffice } from '../src/server/integrations/office-network';
import { uploadRequestSchema } from '../src/server/validation/uploads';
import { createLeaveRequestSchema } from '../src/server/validation/leave';
import { updateTaskSchema } from '../src/server/validation/task-update';
import { attendanceMutationSchema } from '../src/server/validation/attendance';
import { createOfficeNetworkSchema } from '../src/server/validation/office-networks';
import { config } from '../proxy';

describe('authorization', () => {
  it('allows an explicit permission', () => expect(hasPermission({ permissions: ['employees.read'] }, 'employees.read')).toBe(true));
  it('denies missing permissions', () => expect(hasPermission({ permissions: [] }, 'employees.read')).toBe(false));
  it('throws for a forbidden mutation', () => expect(() => requirePermission({ permissions: [] }, 'employees.manage')).toThrow('Forbidden'));
});

describe('signed-out visitors', () => {
  const pages = readdirSync('app/(workspace)', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  it.each(pages)('are sent from /%s to the sign-in page', (page) => expect(config.matcher).toContain(`/${page}/:path*`));
});

describe('office network verification', () => {
  it('fails closed for missing IPs', () => expect(isAuthorizedOfficeIp(null, [{ ipAddress: '203.0.113.10', active: true }])).toBe(false));
  it('allows only an active exact configured network entry', () => {
    const networks = [{ ipAddress: '203.0.113.10', active: true }, { ipAddress: '203.0.113.11', active: false }];
    expect(isAuthorizedOfficeIp('203.0.113.10', networks)).toBe(true);
    expect(isAuthorizedOfficeIp('203.0.113.11', networks)).toBe(false);
  });
});

describe('being at a branch', () => {
  const branch = (values) => ({ id: values.name, active: true, ipAddress: null, latitude: null, longitude: null, radiusMetres: null, ...values });
  const north = branch({ name: 'North', latitude: 5.6, longitude: -0.18, radiusMetres: 200 });
  const south = branch({ name: 'South', latitude: 5.55, longitude: -0.18, radiusMetres: 200 });
  const wired = branch({ name: 'Wired', ipAddress: '203.0.113.10' });
  const strict = branch({ name: 'Strict', ipAddress: '203.0.113.20', latitude: 5.5, longitude: -0.18, radiusMetres: 200 });
  // One degree of latitude is 111,195 metres on the sphere the check uses.
  const metresNorthOf = ({ latitude, longitude }, metres, accuracy = 20) => ({ latitude: latitude + metres / 111_195, longitude, accuracy });

  it('accepts someone inside the allowed distance and says which branch', () => {
    expect(requireOffice([north, south], null, metresNorthOf(south, 150))).toEqual({ officeId: 'South', distanceMetres: 150 });
    expect(requireOffice([north, south], null, metresNorthOf(north, 199))).toMatchObject({ officeId: 'North' });
  });

  it('measures east to west as well as north to south', () => {
    // A degree of longitude at 60 degrees north is half as long as at the equator.
    const oslo = branch({ name: 'Oslo', latitude: 60, longitude: 10, radiusMetres: 200 });
    expect(requireOffice([oslo], null, { latitude: 60, longitude: 10 + 180 / 55_597, accuracy: 20 }).distanceMetres).toBe(180);
    expect(() => requireOffice([oslo], null, { latitude: 60, longitude: 10 + 300 / 55_597, accuracy: 20 })).toThrow('300 m from Oslo');
  });

  it.each([
    ['too far away', [north, south], null, metresNorthOf(north, 201), 'You are about 201 m from North'],
    ['at home', [north, south], null, metresNorthOf(north, 3200), 'You are about 3.2 km from North'],
    ['with a vague location', [north], null, metresNorthOf(north, 0, 201), 'to within 201 m'],
    ['at a branch that is switched off', [{ ...north, active: false }, south], null, metresNorthOf(north, 0), 'from South'],
    ['at the branch but not on its network', [strict, north], '198.51.100.1', metresNorthOf(strict, 0), 'not on the hospital network'],
    ['on the network but not at the branch', [strict], '203.0.113.20', metresNorthOf(strict, 5000), '5.0 km from Strict'],
    ['on another network when no branch uses a location', [wired], '198.51.100.1', metresNorthOf(north, 0), 'not on the hospital network'],
    ['with no branches', [], '203.0.113.10', metresNorthOf(north, 0), 'not set up yet'],
    ['when a branch has nothing to check', [branch({ name: 'Empty' })], '203.0.113.10', metresNorthOf(north, 0), 'not set up yet']
  ])('refuses someone %s', (_, offices, ip, position, message) => expect(() => requireOffice(offices, ip, position)).toThrow(message));

  it('asks for a location only when it could help', () => {
    const code = (offices, ip) => { try { requireOffice(offices, ip); return null; } catch (error) { return error.code; } };
    expect(code([north, wired], '198.51.100.1')).toBe('LOCATION_REQUIRED');
    expect(code([strict], '203.0.113.20')).toBe('LOCATION_REQUIRED');
    expect(code([strict], '198.51.100.1')).toBeUndefined();
    expect(requireOffice([north, wired], '203.0.113.10')).toEqual({ officeId: 'Wired', distanceMetres: null });
  });

  it('needs both when a branch has both', () => expect(requireOffice([strict], '203.0.113.20', metresNorthOf(strict, 40))).toEqual({ officeId: 'Strict', distanceMetres: 40 }));
  it('finds a larger branch when a smaller one is nearer', () => {
    const campus = branch({ name: 'Campus', latitude: 5.605, longitude: -0.18, radiusMetres: 1000 });
    expect(requireOffice([north, campus], null, metresNorthOf(north, 250)).officeId).toBe('Campus');
  });
  it('rejects a location outside the world or without its accuracy', () => {
    const valid = (location) => attendanceMutationSchema.safeParse({ location }).success;
    expect(valid({ latitude: 5.6, longitude: -0.18, accuracy: 12.5 })).toBe(true);
    for (const location of [{ latitude: 91, longitude: 0, accuracy: 5 }, { latitude: 0, longitude: -181, accuracy: 5 }, { latitude: 5.6, longitude: -0.18 }, { latitude: 5.6, longitude: -0.18, accuracy: -1 }, { latitude: '5.6', longitude: -0.18, accuracy: 5 }]) expect(valid(location)).toBe(false);
  });
});

describe('upload validation', () => {
  it('accepts an approved image within the size limit', () => expect(uploadRequestSchema.safeParse({ filename: 'policy.png', contentType: 'image/png', contentLength: 1024 }).success).toBe(true));
  it('rejects an oversized upload', () => expect(uploadRequestSchema.safeParse({ filename: 'large.pdf', contentType: 'application/pdf', contentLength: 10 * 1024 * 1024 + 1 }).success).toBe(false));
  it('rejects executable content types', () => expect(uploadRequestSchema.safeParse({ filename: 'script.exe', contentType: 'application/octet-stream', contentLength: 1024 }).success).toBe(false));
});

describe('workflow validation', () => {
  it('rejects a leave request whose end precedes its start', () => expect(createLeaveRequestSchema.safeParse({ leaveType: 'annual', startDate: '2026-12-20', endDate: '2026-12-19', reason: 'Annual leave' }).success).toBe(false));
  it('accepts valid task status changes', () => expect(updateTaskSchema.safeParse({ status: 'in_progress' }).success).toBe(true));
  it('rejects unknown task statuses', () => expect(updateTaskSchema.safeParse({ status: 'finished' }).success).toBe(false));
});

describe('office network input validation', () => {
  it('accepts IPv4 and IPv6 addresses', () => {
    expect(createOfficeNetworkSchema.safeParse({ name: 'Main office', ipAddress: '203.0.113.10' }).success).toBe(true);
    expect(createOfficeNetworkSchema.safeParse({ name: 'IPv6 office', ipAddress: '2001:db8::10' }).success).toBe(true);
  });
  it('needs a complete location, an internet address, or both', () => {
    const valid = (values) => createOfficeNetworkSchema.safeParse({ name: 'North', ...values }).success;
    const location = { latitude: 5.6, longitude: -0.18, radiusMetres: 200 };
    expect(valid({ location })).toBe(true);
    expect(valid({ location, ipAddress: '203.0.113.10' })).toBe(true);
    for (const values of [{}, { location: { latitude: 5.6, longitude: -0.18 } }, { location: { ...location, latitude: 95 } }, { location: { ...location, radiusMetres: 20 } }, { location: { ...location, radiusMetres: 5000 } }]) expect(valid(values)).toBe(false);
  });
  it('rejects malformed IP addresses', () => expect(createOfficeNetworkSchema.safeParse({ name: 'Invalid', ipAddress: 'not-an-ip' }).success).toBe(false));
});
