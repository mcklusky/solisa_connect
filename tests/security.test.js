import { describe, expect, it } from 'vitest';
import { hasPermission, requirePermission } from '../src/server/auth/authorization';
import { isAuthorizedOfficeIp } from '../src/server/integrations/office-network';
import { uploadRequestSchema } from '../src/server/validation/uploads';
import { createLeaveRequestSchema } from '../src/server/validation/leave';
import { updateTaskSchema } from '../src/server/validation/task-update';
import { createOfficeNetworkSchema } from '../src/server/validation/office-networks';

describe('authorization', () => {
  it('allows an explicit permission', () => expect(hasPermission({ permissions: ['employees.read'] }, 'employees.read')).toBe(true));
  it('denies missing permissions', () => expect(hasPermission({ permissions: [] }, 'employees.read')).toBe(false));
  it('throws for a forbidden mutation', () => expect(() => requirePermission({ permissions: [] }, 'employees.manage')).toThrow('Forbidden'));
});

describe('office network verification', () => {
  it('fails closed for missing IPs', () => expect(isAuthorizedOfficeIp(null, [{ ipAddress: '203.0.113.10', active: true }])).toBe(false));
  it('allows only an active exact configured network entry', () => {
    const networks = [{ ipAddress: '203.0.113.10', active: true }, { ipAddress: '203.0.113.11', active: false }];
    expect(isAuthorizedOfficeIp('203.0.113.10', networks)).toBe(true);
    expect(isAuthorizedOfficeIp('203.0.113.11', networks)).toBe(false);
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
  it('rejects malformed IP addresses', () => expect(createOfficeNetworkSchema.safeParse({ name: 'Invalid', ipAddress: 'not-an-ip' }).success).toBe(false));
});
