import WorkspaceShell from '../../src/components/workspace-shell';

const navigation = [['/dashboard', 'Dashboard'], ['/messages', 'Messages'], ['/announcements', 'Announcements'], ['/tasks', 'Tasks'], ['/attendance', 'Attendance'], ['/directory', 'Directory'], ['/profile', 'My profile'], ['/assets', 'My assets'], ['/documents', 'Documents'], ['/leave', 'Leave'], ['/reports', 'Reports'], ['/helpdesk', 'Helpdesk'], ['/administration', 'Administration']];

export default function WorkspaceLayout({ children }) { return <WorkspaceShell>{children}</WorkspaceShell>; }
