'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MessagesSquare } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import Conversation from '../../../src/components/conversation';
import { ChannelRow } from '../../../src/components/dashboard-view';
import { CreateDialog, Form } from '../../../src/components/dialog';
import { EmptyState, Field, ListSkeleton, Loaded } from '../../../src/components/ui';
import { reload, useApi, useNow } from '../../../src/components/use-api';

const TYPES = [['group', 'Group: people working on something together'], ['department', 'Department: one team'], ['company', 'Hospital-wide']];

function Messages() {
  const channels = useApi('/api/channels'); const now = useNow(); const router = useRouter(); const params = useSearchParams();
  const [query, setQuery] = useState('');
  const selected = channels.data?.find((item) => item.channel.id === params.get('channel'));
  const visible = channels.data?.filter((item) => item.channel.name.toLowerCase().includes(query.trim().toLowerCase())) || [];
  async function create(values, close) { const channel = await apiRequest('/api/channels', 'POST', values); await reload('/api/channels'); close(); router.push(`/messages?channel=${channel.id}`); }
  return <div className="panel flex h-[calc(100dvh-7.5rem)] min-h-96 overflow-hidden max-md:-mx-4 max-md:-my-6 max-md:h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] max-md:rounded-none max-md:border-0 lg:h-[calc(100dvh-7.5rem)]">
    <title>{`${selected ? `${selected.channel.name} · ` : ''}Messages · Solis Connect`}</title>
    <section className={`flex min-h-0 w-full flex-col border-line md:w-72 md:flex-none md:border-r lg:w-80 ${selected ? 'max-md:hidden' : ''}`} aria-label="Channels">
      <div className="grid gap-3 border-b border-line p-4"><div className="flex items-center justify-between gap-2"><h1 className="text-xl">Messages</h1><CreateDialog label="New channel" size="sm" description="You will be its administrator and can add people next.">{(close) => <Form submitLabel="Create channel" onCancel={close} onSubmit={(values) => create(values, close)}><Field label="Name" name="name" minLength={2} maxLength={120} required autoFocus /><Field label="What is it for" name="description" maxLength={500} /><Field label="Type" as="select" name="channelType" options={TYPES} required /></Form>}</CreateDialog></div>
        {channels.data?.length > 5 && <Field label="Find a channel" hideLabel type="search" placeholder="Find a channel" value={query} onChange={(event) => setQuery(event.target.value)} />}</div>
      <nav className="rows min-h-0 flex-1 overflow-y-auto" aria-label="Channels">{now ? <Loaded request={channels} empty={<EmptyState icon={MessagesSquare} title="No channels yet">Start one for your team, or ask a colleague to add you to theirs.</EmptyState>}>{() => visible.length ? visible.map((item) => <ChannelRow item={item} now={now} active={item === selected} href={`/messages?channel=${item.channel.id}`} key={item.channel.id} />) : <p className="p-6 text-center text-sm text-soft">No channel matches “{query}”.</p>}</Loaded> : <ListSkeleton />}</nav>
    </section>
    {selected ? <Conversation item={selected} key={selected.channel.id} onBack={() => router.push('/messages')} /> : <div className="grid flex-1 place-items-center max-md:hidden">{channels.data?.length > 0 && <EmptyState icon={MessagesSquare} title="Choose a channel">Pick a conversation on the left to read and reply.</EmptyState>}</div>}
  </div>;
}

export default function MessagesPage() { return <Suspense fallback={<div className="panel"><ListSkeleton /></div>}><Messages /></Suspense>; }
