export const ROLES = ['SUPER_ADMINISTRATOR', 'HR_ADMINISTRATOR', 'IT_ADMINISTRATOR', 'MANAGEMENT', 'DEPARTMENT_MANAGER', 'SUPERVISOR', 'EMPLOYEE', 'NEW_EMPLOYEE'];
export const PERMISSIONS = ['departments.read', 'departments.manage', 'employees.read', 'employees.manage', 'roles.manage', 'office_networks.manage', 'attendance.write', 'attendance.read', 'announcements.read', 'announcements.manage', 'reports.manage'];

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
