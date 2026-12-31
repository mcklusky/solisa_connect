import { ArrowLeftRight, Building2, CalendarDays, ClipboardList, ClipboardPen, Clock, FileText, Laptop, LifeBuoy, ListChecks, MapPin, Megaphone, MessagesSquare, ScrollText, Send, Settings2, ShieldCheck, SquareKanban, Sun, UserCog, Users } from 'lucide-react';

// "needs" hides what someone cannot use. The server enforces the same permission on every request.
export const NAVIGATION = [
  { items: [{ href: '/dashboard', label: 'Today', icon: Sun }] },
  { title: 'Communication', items: [
    { href: '/messages', label: 'Messages', icon: MessagesSquare },
    { href: '/announcements', label: 'Announcements', icon: Megaphone, needs: 'announcements.read' }
  ] },
  { title: 'My work', items: [
    { href: '/attendance', label: 'Attendance', icon: Clock, needs: 'attendance.read' },
    { href: '/swaps', label: 'Shift swaps', icon: ArrowLeftRight },
    { href: '/tasks', label: 'Tasks', icon: ListChecks },
    { href: '/projects', label: 'Projects', icon: SquareKanban },
    { href: '/leave', label: 'Leave', icon: CalendarDays },
    { href: '/reports', label: 'Reports', icon: ClipboardList }
  ] },
  { title: 'Hospital', items: [
    { href: '/directory', label: 'Directory', icon: Users, needs: 'employees.read' },
    { href: '/documents', label: 'Documents', icon: FileText },
    { href: '/helpdesk', label: 'IT helpdesk', icon: LifeBuoy },
    { href: '/assets', label: 'My equipment', icon: Laptop }
  ] }
];

export const ADMINISTRATION = [
  { href: '/administration/employees', label: 'Employees', icon: UserCog, needs: 'employees.manage', about: 'Create accounts, assign roles and remove access.' },
  { href: '/administration/departments', label: 'Departments', icon: Building2, needs: 'departments.manage', about: 'The teams people belong to.' },
  { href: '/administration/announcements', label: 'Publish announcements', icon: Send, needs: 'announcements.manage', about: 'Send a notice and see who has acknowledged it.' },
  { href: '/administration/reports', label: 'Report templates', icon: ClipboardPen, needs: 'reports.manage', about: 'Decide which questions each report asks.' },
  { href: '/administration/networks', label: 'Branches', icon: MapPin, needs: 'office_networks.manage', about: 'Where staff are allowed to check in from.' },
  { href: '/administration/roles', label: 'Roles and permissions', icon: ShieldCheck, needs: 'roles.manage', about: 'What each role can see and do.' },
  { href: '/administration/audit', label: 'Audit log', icon: ScrollText, needs: 'roles.manage', about: 'Who changed what, and when.' }
];
export const ADMINISTRATION_HOME = { href: '/administration', label: 'Administration', icon: Settings2 };

export const allowed = (items, account) => items.filter(({ needs }) => !needs || account?.permissions.includes(needs));
// Until the account has loaded, show what everyone has, so the menu does not jump.
export const navigationFor = (account) => NAVIGATION.map((group) => ({ ...group, items: account ? allowed(group.items, account) : group.items })).filter((group) => group.items.length);

const EXTRA = { '/profile': 'Profile and settings', '/notifications': 'Notifications', '/documents/upload': 'Upload', '/administration': 'Administration' };
const LABELS = Object.fromEntries([...NAVIGATION.flatMap((group) => group.items), ...ADMINISTRATION].map(({ href, label }) => [href, label]));
export function breadcrumbs(pathname) {
  const parts = pathname.split('/').filter(Boolean); const group = NAVIGATION.find(({ title, items }) => title && items.some(({ href }) => href === `/${parts[0]}`));
  return [...(group ? [{ label: group.title }] : []), ...parts.map((_, index) => `/${parts.slice(0, index + 1).join('/')}`).map((href) => ({ href, label: EXTRA[href] || LABELS[href] })).filter(({ label }) => label)];
}
