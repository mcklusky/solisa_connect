import { sentence } from './format';
import { roleLabel } from './role-label';

const ACTIONS = {
  'employee.created': 'Created an employee account', 'employee.updated': 'Updated an employee', 'employee.password_reset': 'Reset a password', 'account.password_changed': 'Changed their own password',
  'role.permissions_changed': 'Changed what a role can do', 'office_network.created': 'Added a branch', 'office_network.updated': 'Changed a branch', 'office_network.status_changed': 'Switched a branch on or off',
  'channel.members_added': 'Added people to a channel', 'channel.member_removed': 'Removed someone from a channel', 'channel.left': 'Left a channel',
  'project.members_added': 'Added people to a project', 'project.member_removed': 'Removed someone from a project', 'project.left': 'Left a project', 'project.updated': 'Changed a project', 'project.archived': 'Archived a project', 'project.restored': 'Restored a project', 'task.deleted': 'Deleted a task from a project'
};
export const auditAction = (action) => ACTIONS[action] || sentence(action.replaceAll('.', ' '));

const FIELDS = { name: 'name', email: 'email', employeeNumber: 'employee ID', jobTitle: 'job title', departmentId: 'department', joinedAt: 'start date', active: 'access', roles: 'roles' };
// Metadata is stored as JSON; only the parts a person can act on are shown.
export function auditDetail(log) {
  let data; try { data = JSON.parse(log.metadata || '{}'); } catch { return log.metadata; }
  return [
    log.subject || data.name || data.channel, data.role && roleLabel(data.role), data.ipAddress,
    data.location && `Within ${data.location.radiusMetres} metres of ${data.location.latitude}, ${data.location.longitude}`,
    data.fields && `Changed ${data.fields.map((field) => FIELDS[field] || field).join(', ')}`,
    data.roles && `Roles: ${data.roles.map(roleLabel).join(', ')}`,
    data.previousRoles && `Before: ${data.previousRoles.map(roleLabel).join(', ') || 'none'}`,
    data.permissions && `${data.permissions.length} permissions`,
    typeof data.active === 'boolean' && (data.active ? 'Switched on' : 'Switched off'),
    data.added && `${data.added} added`
  ].filter(Boolean).join('. ');
}
