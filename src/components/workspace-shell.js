'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import Image from 'next/image';
import ThemeToggle from './theme-toggle';
import NotificationBell from './notification-bell';
const navigation = [{ href: '/dashboard', label: 'Overview', icon: '⌂' }, { href: '/messages', label: 'Messages', icon: '✦' }, { href: '/announcements', label: 'Announcements', icon: '◈' }, { href: '/tasks', label: 'Tasks', icon: '✓' }, { href: '/attendance', label: 'Attendance', icon: '◷' }, { href: '/directory', label: 'People directory', icon: '◎' }, { href: '/documents', label: 'Documents', icon: '▤' }, { href: '/leave', label: 'Leave', icon: '▱' }, { href: '/reports', label: 'Reports', icon: '▥' }, { href: '/helpdesk', label: 'Helpdesk', icon: '?' }];
function NavLink({ item, mobile = false }) { const pathname = usePathname(); const active = pathname === item.href || pathname.startsWith(`${item.href}/`); return <Link href={item.href} className={`nav-link ${active ? 'nav-link-active' : ''} ${mobile ? 'nav-link-mobile' : ''}`}><span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></Link>; }
const administration = { href: '/administration', label: 'Administration', icon: '⚙' };
const leave = () => signOut({ callbackUrl: '/login' });
export default function WorkspaceShell({ children }) {
  const pathname = usePathname(); const router = useRouter(); const [account, setAccount] = useState(null);
  useEffect(() => { fetch('/api/employees/me').then(async (response) => { if (response.status === 401) return leave(); if (response.ok) setAccount((await response.json()).data); }).catch(() => undefined); }, []);
  const mustChangePassword = account?.mustChangePassword;
  useEffect(() => { if (mustChangePassword && pathname !== '/profile') router.replace('/profile'); }, [mustChangePassword, pathname, router]);
  const resources = account?.permissions.some((permission) => permission.endsWith('.manage')) ? [...navigation.slice(6), administration] : navigation.slice(6);
  return <div className="workspace-shell"><a className="skip-link" href="#main-content">Skip to content</a><aside className="workspace-sidebar"><Link href="/dashboard" className="brand-lockup"><Image src="/brand/solis-logo.png" width={145} height={42} alt="Solis Hospital" /><span className="brand-status"><i /> Employee workspace</span></Link><div className="sidebar-label">Workspace</div><nav aria-label="Primary navigation" className="sidebar-nav">{navigation.slice(0, 6).map((item) => <NavLink item={item} key={item.href} />)}</nav><div className="sidebar-label sidebar-label-spaced">Resources</div><nav aria-label="Resources" className="sidebar-nav">{resources.map((item) => <NavLink item={item} key={item.href} />)}</nav><div className="sidebar-footer"><Link href="/profile" className="profile-chip"><span className="avatar">SC</span><span><strong>My profile</strong><small>Account settings</small></span><span className="profile-chevron">›</span></Link></div></aside><div className="workspace-content"><header className="workspace-header"><div className="header-search"><span aria-hidden="true">⌕</span><input aria-label="Search Solis Connect" placeholder="Search Solis Connect" /><kbd>⌘ K</kbd></div><div className="header-actions"><span className="header-date">Wednesday, December 30</span><NotificationBell /><ThemeToggle /><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 whitespace-nowrap" onClick={leave} type="button">Sign out</button></div></header><main id="main-content">{children}</main></div><nav aria-label="Mobile navigation" className="mobile-nav">{navigation.slice(0, 5).map((item) => <NavLink item={item} mobile key={item.href} />)}</nav></div>;
}
