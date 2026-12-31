// Plain words for each permission, grouped the way an administrator thinks about them.
export const PERMISSION_GROUPS = [
  ['Attendance', { 'attendance.read': 'See their own attendance', 'attendance.write': 'Check in and out' }],
  ['Announcements', { 'announcements.read': 'Read announcements', 'announcements.manage': 'Publish announcements' }],
  ['People', { 'employees.read': 'Use the staff directory', 'employees.manage': 'Manage employee accounts', 'departments.read': 'See departments', 'departments.manage': 'Add departments' }],
  ['Administration', { 'reports.manage': 'Create report templates', 'office_networks.manage': 'Manage the branches staff check in from', 'roles.manage': 'Manage roles, permissions and the audit log' }]
];
