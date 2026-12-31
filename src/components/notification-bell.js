'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { apiRequest } from './api-request';
import { when } from './format';
import { Popover } from './menu';
import { useApi, useNow } from './use-api';

export function useNotifications() {
  const request = useApi('/api/notifications');
  const mark = (test) => request.update((data) => { const items = data.items.map((item) => test(item) && !item.readAt ? { ...item, readAt: new Date().toISOString() } : item); return { items, unread: items.filter((item) => !item.readAt).length }; });
  return {
    ...request,
    // Shown as read at once; if saving fails, the next refresh brings it back.
    read: (item) => { if (item.readAt) return; mark(({ id }) => id === item.id); apiRequest(`/api/notifications/${item.id}/read`, 'POST').catch(() => request.reload()); },
    readAll: async () => { await apiRequest('/api/notifications/read-all', 'POST'); mark(() => true); }
  };
}

export function NotificationRow({ item, onRead }) {
  const now = useNow();
  const content = <><span className={`mt-1.75 size-2 flex-none rounded-full ${item.readAt ? '' : 'bg-accent'}`} aria-hidden="true" /><span className="min-w-0"><span className={`block ${item.readAt ? '' : 'font-bold'}`}>{!item.readAt && <span className="sr-only">Unread: </span>}{item.title}</span><span className="block text-sm text-soft">{item.body}</span><span className="block text-[0.8125rem] text-faint">{now && when(item.createdAt, now)}</span></span></>;
  const classes = 'flex w-full gap-3 px-4 py-3 text-left hover:bg-sunken';
  return item.href ? <Link className={classes} href={item.href} onClick={() => onRead(item)}>{content}</Link> : <button className={classes} type="button" onClick={() => onRead(item)}>{content}</button>;
}

export default function NotificationBell() {
  const { data, error, read } = useNotifications();
  const unread = data?.unread || 0;
  return <Popover width="min(23rem, calc(100vw - 1rem))" className="btn btn-icon relative on-rail max-md:text-rail-ink max-md:hover:bg-rail-active" label={unread ? `Notifications, ${unread} unread` : 'Notifications'} trigger={<><Bell aria-hidden="true" />{unread > 0 && <span className="count absolute top-0.5 right-0.5" aria-hidden="true">{unread}</span>}</>}>
    <div className="-m-1.5">
      <h2 className="border-b border-line px-4 py-3">Notifications</h2>
      <div className="rows max-h-[60dvh] overflow-y-auto">{data?.items.slice(0, 6).map((item) => <NotificationRow item={item} key={item.id} onRead={read} />)}{data && !data.items.length && <p className="px-4 py-6 text-center text-sm text-soft">Nothing yet. Announcements, shift swaps and channel invitations appear here.</p>}{!data && <p className="px-4 py-6 text-center text-sm text-soft">{error ? error.message : 'Loading…'}</p>}</div>
      <Link className="link block border-t border-line px-4 py-3 text-center text-sm" href="/notifications">See all notifications</Link>
    </div>
  </Popover>;
}
