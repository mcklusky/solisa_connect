'use client';

import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { NotificationRow, useNotifications } from '../../../src/components/notification-bell';
import { toast } from '../../../src/components/toast';
import { Button, EmptyState, FormError, Loaded, PageHeader, Tabs } from '../../../src/components/ui';
import { useAction } from '../../../src/components/use-api';

export default function NotificationsPage() {
  const notifications = useNotifications(); const [view, setView] = useState('all');
  const [readAll, busy, error] = useAction(async () => { await notifications.readAll(); toast('All notifications marked as read'); });
  const unread = notifications.data?.unread;
  return <>
    <PageHeader title="Notifications" description="Your latest 50, newest first.">{unread > 0 && <Button variant="secondary" icon={CheckCheck} busy={busy} onClick={readAll}>Mark all as read</Button>}</PageHeader>
    <FormError error={error} />
    <section className="panel overflow-hidden" aria-label="Notifications">
      <div className="border-b border-line p-2"><Tabs label="Show" value={view} onChange={setView} options={[['all', 'All', notifications.data?.items.length], ['unread', 'Unread', unread]]} /></div>
      <Loaded request={notifications}>{({ items }) => { const visible = view === 'all' ? items : items.filter((item) => !item.readAt); return visible.length ? <div className="rows">{visible.map((item) => <NotificationRow item={item} key={item.id} onRead={notifications.read} />)}</div> : <EmptyState icon={Bell} title={view === 'all' ? 'No notifications yet' : 'You are up to date'}>Announcements, shift swaps and channel invitations appear here.</EmptyState>; }}</Loaded>
    </section>
  </>;
}
