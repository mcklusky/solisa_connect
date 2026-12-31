'use client';

import { useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { Announcement, useAnnouncements } from '../../../src/components/announcements';
import { Button, EmptyState, ListSkeleton, Loaded, PageHeader, Tabs } from '../../../src/components/ui';
import { useAccount, useNow } from '../../../src/components/use-api';

export default function AnnouncementsPage() {
  const announcements = useAnnouncements(); const account = useAccount(); const now = useNow();
  const [view, setView] = useState('all');
  const waiting = announcements.data?.filter((item) => !item.acknowledgedAt).length;
  const ready = Boolean(now && announcements.data);
  // The list arrives after the page, so the browser cannot follow a link to one announcement by itself.
  useEffect(() => { if (ready && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView(); }, [ready]);
  return <>
    <PageHeader title="Announcements" description="Notices from the hospital. Acknowledge each one so the sender knows you have read it.">{account?.permissions.includes('announcements.manage') && <Button href="/administration/announcements" icon={Send}>Publish</Button>}</PageHeader>
    <section className="panel" aria-label="Announcements">
      <div className="border-b border-line p-2"><Tabs label="Show" value={view} onChange={setView} options={[['all', 'All', announcements.data?.length], ['waiting', 'To acknowledge', waiting]]} /></div>
      {now ? <Loaded request={announcements} empty={<EmptyState icon={Megaphone} title="No announcements">Notices from the hospital will appear here.</EmptyState>}>{(items) => { const visible = view === 'all' ? items : items.filter((item) => !item.acknowledgedAt); return visible.length ? <div className="rows">{visible.map((item) => <Announcement item={item} now={now} onAcknowledge={announcements.acknowledge} key={item.id} />)}</div> : <EmptyState icon={Megaphone} title="You are up to date">You have acknowledged every announcement.</EmptyState>; }}</Loaded> : <ListSkeleton />}
    </section>
  </>;
}
