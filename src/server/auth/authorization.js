export const PERMISSIONS = ['departments.read', 'departments.manage', 'employees.read', 'employees.manage', 'roles.manage', 'office_networks.manage', 'attendance.write', 'attendance.read', 'announcements.read', 'announcements.manage', 'reports.manage'];

const newStarter = ['announcements.read', 'attendance.read', 'attendance.write'];
const staff = [...newStarter, 'departments.read', 'employees.read'];
// Starting point only: administrators change these at /administration/roles.
export const DEFAULT_ROLE_PERMISSIONS = {
  SUPER_ADMINISTRATOR: PERMISSIONS,
  HR_ADMINISTRATOR: [...staff, 'employees.manage', 'departments.manage', 'announcements.manage'],
  IT_ADMINISTRATOR: [...staff, 'office_networks.manage'],
  MANAGEMENT: [...staff, 'announcements.manage', 'reports.manage'],
  DEPARTMENT_MANAGER: [...staff, 'reports.manage'],
  SUPERVISOR: staff,
  EMPLOYEE: staff,
  NEW_EMPLOYEE: newStarter
};

export function hasPermission(actor, permission, scope = {}) {
  if (!actor) return false;
  if (actor.permissions?.includes(permission)) return true;
  if (scope.departmentId && actor.departmentIds?.includes(scope.departmentId) && actor.departmentPermissions?.includes(permission)) return true;
  return false;
}

export function requirePermission(actor, permission, scope) {
  if (!hasPermission(actor, permission, scope)) { const error = new Error('Forbidden'); error.status = 403; throw error; }
  return actor;
}
