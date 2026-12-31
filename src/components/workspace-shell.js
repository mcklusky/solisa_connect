'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, LogOut, Menu, Search, UserRound } from 'lucide-react';
import CommandPalette from './command-palette';
import { Dialog } from './dialog';
import { Popover } from './menu';
import { ADMINISTRATION, ADMINISTRATION_HOME, allowed, breadcrumbs, navigationFor } from './navigation';
import NotificationBell from './notification-bell';
import { Avatar } from './ui';
import { ACCOUNT, reload, useApi } from './use-api';

const leave = () => signOut({ callbackUrl: '/login' });
const REFRESH_MS = 120_000;

function NavItem({ item, badge, onClick }) {
  const pathname = usePathname();
  const active = pathname === item.href || (item.href !== '/administration' && pathname.startsWith(`${item.href}/`));
  return <Link className="nav-item" href={item.href} title={item.label} aria-current={active ? 'page' : undefined} onClick={onClick}><item.icon aria-hidden="true" /><span className="rail-label flex-1">{item.label}</span>{badge > 0 && <span className="count">{badge}<span className="sr-only"> unread</span></span>}</Link>;
}

function Navigation({ account, unread, onNavigate }) {
  const pathname = usePathname(); const inside = pathname.startsWith('/administration');
  const [toggled, setToggled] = useState(null);
  const administration = allowed(ADMINISTRATION, account); const expanded = toggled ?? inside;
  return <nav className="grid gap-4" aria-label="Main">
    {navigationFor(account).map((group) => <div className="grid gap-0.5" key={group.title || 'today'}>{group.title && <p className="nav-title rail-wide">{group.title}</p>}{group.items.map((item) => <NavItem item={item} badge={item.href === '/messages' ? unread : 0} key={item.href} onClick={onNavigate} />)}</div>)}
    {administration.length > 0 && <div className="grid gap-0.5">
      <div className="flex items-center gap-1"><NavItem item={ADMINISTRATION_HOME} onClick={onNavigate} /><button className="rail-wide grid size-9 flex-none place-items-center rounded-lg hover:bg-rail-active" type="button" aria-expanded={expanded} aria-label="Administration pages" onClick={() => setToggled(!expanded)}><ChevronDown className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" /></button></div>
      {expanded && <div className="rail-wide grid gap-0.5 pl-2">{administration.map((item) => <NavItem item={item} key={item.href} onClick={onNavigate} />)}</div>}
    </div>}
  </nav>;
}

function AccountMenu({ account }) {
  return <Popover width="16rem" className="on-rail rounded-lg" label="Your account" trigger={<Avatar name={account?.name} />}>
    {account && <div className="border-b border-line px-2.5 pt-1.5 pb-3"><p className="truncate font-bold">{account.name}</p><p className="truncate text-sm text-soft">{account.jobTitle}</p></div>}
    <Link className="menu-item mt-1" href="/profile"><UserRound aria-hidden="true" />Profile and settings</Link>
    <button className="menu-item" type="button" onClick={leave}><LogOut aria-hidden="true" />Sign out</button>
  </Popover>;
}

function toggleRail() {
  const { dataset } = document.documentElement; const narrow = dataset.rail !== 'narrow';
  if (narrow) dataset.rail = 'narrow'; else delete dataset.rail;
  try { localStorage.setItem('solis-rail', narrow ? 'narrow' : 'wide'); } catch { /* private browsing: lasts for this visit */ }
}

export default function WorkspaceShell({ children }) {
  const pathname = usePathname(); const router = useRouter();
  const { data: account, error } = useApi(ACCOUNT); const { data: channels } = useApi('/api/channels');
  const [searching, setSearching] = useState(false); const [more, setMore] = useState(false);
  const unread = channels?.reduce((total, channel) => total + channel.unread, 0) || 0;
  const locked = account?.mustChangePassword && pathname !== '/profile';
  const trail = breadcrumbs(pathname);

  useEffect(() => { if (error?.status === 401) leave(); }, [error]);
  useEffect(() => { if (locked) router.replace('/profile'); }, [locked, router]);
  // The administration pages can sit below the fold of the menu, so keep the current one in view.
  useEffect(() => { document.querySelector('.rail [aria-current=page]')?.scrollIntoView({ block: 'nearest' }); }, [pathname, account]);
  useEffect(() => {
    // shortcut: unread counts refresh every two minutes while the tab is visible; push them over Ably if that proves too slow.
    const refresh = () => { if (document.visibilityState === 'visible') { reload('/api/channels'); reload('/api/notifications'); } };
    const timer = setInterval(refresh, REFRESH_MS);
    const shortcut = (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearching(true); } };
    document.addEventListener('visibilitychange', refresh); document.addEventListener('keydown', shortcut);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); document.removeEventListener('keydown', shortcut); };
  }, []);

  const tabs = ['/dashboard', '/messages', '/attendance', '/tasks'].flatMap((href) => navigationFor(account).flatMap((group) => group.items).filter((item) => item.href === href));
  const inTabs = tabs.some(({ href }) => pathname.startsWith(href));
  return <div className="shell">
    <a className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:font-bold" href="#main-content">Skip to content</a>
    <aside className="rail">
      <Link className="flex-none px-5 pt-4 pb-3 [@container_rail_(max-width:6rem)]:px-3" href="/dashboard" aria-label="Solis Connect, today"><Image className="h-auto w-27 max-w-full" src="/brand/solis-logo-dark.png" width={268} height={202} alt="Solis Hospital" priority /></Link>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-1 [scrollbar-width:thin]"><Navigation account={account} unread={unread} /></div>
      <div className="hidden border-t border-rail-active p-3 min-[1100px]:block"><button className="nav-item" type="button" onClick={toggleRail}><ChevronsLeft className="rail-wide" aria-hidden="true" /><ChevronsRight className="hidden [[data-rail=narrow]_&]:block" aria-hidden="true" /><span className="rail-label">Collapse menu</span></button></div>
    </aside>
    <div className="flex min-w-0 flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface px-4 max-md:border-0 max-md:bg-rail max-md:text-rail-ink sm:px-6 lg:px-8">
        <Link className="mr-auto md:hidden" href="/dashboard" aria-label="Solis Connect, today"><Image className="h-10 w-auto" src="/brand/solis-logo-dark.png" width={268} height={202} alt="Solis Hospital" priority /></Link>
        <nav className="mr-auto min-w-0 max-md:hidden" aria-label="Breadcrumb"><ol className="flex items-center gap-1.5 text-sm">{trail.map((crumb, index) => <li className="flex items-center gap-1.5" key={crumb.label}>{index > 0 && <ChevronRight className="size-3.5 text-faint" aria-hidden="true" />}{index === trail.length - 1 ? <span className="font-semibold" aria-current="page">{crumb.label}</span> : crumb.href ? <Link className="link" href={crumb.href}>{crumb.label}</Link> : <span className="text-faint">{crumb.label}</span>}</li>)}</ol></nav>
        <button className="btn btn-secondary w-64 justify-start font-normal text-faint max-lg:w-auto max-md:hidden" type="button" onClick={() => setSearching(true)}><Search aria-hidden="true" />Search<kbd className="ml-auto rounded border border-line px-1.5 font-sans text-xs max-lg:hidden">Ctrl K</kbd></button>
        <button className="btn btn-icon on-rail text-rail-ink hover:bg-rail-active md:hidden" type="button" aria-label="Search" onClick={() => setSearching(true)}><Search aria-hidden="true" /></button>
        <NotificationBell />
        <AccountMenu account={account} />
      </header>
      <main className="mx-auto w-full max-w-[76rem] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8" id="main-content" tabIndex={-1}>{locked ? null : children}</main>
    </div>
    <nav className="tabbar" aria-label="Quick navigation">
      {tabs.map((item) => <Link className="tab-link" href={item.href} key={item.href} aria-current={pathname.startsWith(item.href) ? 'page' : undefined}><item.icon aria-hidden="true" />{item.label}{item.href === '/messages' && unread > 0 && <span className="count">{unread}<span className="sr-only"> unread</span></span>}</Link>)}
      <button className="tab-link" type="button" aria-current={inTabs ? undefined : 'page'} onClick={() => setMore(true)}><Menu aria-hidden="true" />More</button>
    </nav>
    <Dialog open={more} onClose={() => setMore(false)} title="All of Solis Connect"><div className="more-menu -m-2"><Navigation account={account} unread={unread} onNavigate={() => setMore(false)} /></div></Dialog>
    <CommandPalette open={searching} onClose={() => setSearching(false)} />
  </div>;
}
