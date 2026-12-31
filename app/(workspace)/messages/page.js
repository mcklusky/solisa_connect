'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MessagesSquare, PenLine } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { ColleagueField, openDirect } from '../../../src/components/colleague';
import Conversation from '../../../src/components/conversation';
import { ChannelRow, isStarted } from '../../../src/components/dashboard-view';
import { CreateDialog, Form } from '../../../src/components/dialog';
import { EmptyState, Field, ListSkeleton, Loaded } from '../../../src/components/ui';
import { reload, useAccount, useApi, useNow, useRefresh } from '../../../src/components/use-api';

const TYPES = [['group', 'Group: people working on something together'], ['department', 'Department: one team'], ['company', 'Hospital-wide']];

function Messages() {
  const channels = useApi('/api/channels'); const now = useNow(); const router = useRouter(); const params = useSearchParams();
  const account = useAccount(); const [query, setQuery] = useState('');
  useRefresh('/api/channels', 15_000);
  const selected = channels.data?.find((item) => item.channel.id === params.get('channel'));
  const visible = channels.data?.filter((item) => (item === selected || isStarted(item)) && item.channel.name.toLowerCase().includes(query.trim().toLowerCase())) || [];
  async function create(values, close) { const channel = await apiRequest('/api/channels', 'POST', values); await reload('/api/channels'); close(); router.push(`/messages?channel=${channel.id}`); }
  return <div className="panel flex h-[calc(100dvh-7.5rem)] min-h-96 overflow-hidden max-md:-mx-4 max-md:-my-6 max-md:h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] max-md:rounded-none max-md:border-0 lg:h-[calc(100dvh-7.5rem)]">
    {selected && <h1 className="sr-only md:hidden">Messages</h1>}
    <title>{`${selected ? `${selected.channel.name} · ` : ''}Messages · Solis Connect`}</title>
    <section className={`flex min-h-0 w-full flex-col border-line md:w-72 md:flex-none md:border-r lg:w-80 ${selected ? 'max-md:hidden' : ''}`} aria-label="Conversations">
      <div className="grid gap-3 border-b border-line p-4"><h1 className="text-xl">Messages</h1>
        <div className="flex gap-2 *:flex-1">{account?.permissions.includes('employees.read') && <CreateDialog label="New message" size="sm" icon={PenLine} linked={false} description="Only you and the person you choose can read it.">{(close) => <Form submitLabel="Start writing" onCancel={close} onSubmit={async ({ colleagueId }) => { await openDirect(colleagueId, router); close(); }}><ColleagueField label="To" /></Form>}</CreateDialog>}<CreateDialog label="New channel" size="sm" variant="secondary" description="You will be its administrator and can add people next.">{(close) => <Form submitLabel="Create channel" onCancel={close} onSubmit={(values) => create(values, close)}><Field label="Name" name="name" minLength={2} maxLength={120} required autoFocus /><Field label="What is it for" name="description" maxLength={500} /><Field label="Type" as="select" name="channelType" options={TYPES} required /></Form>}</CreateDialog></div>
        {channels.data?.length > 5 && <Field label="Find a conversation" hideLabel type="search" placeholder="Find a conversation" value={query} onChange={(event) => setQuery(event.target.value)} />}</div>
      <nav className="rows min-h-0 flex-1 overflow-y-auto" aria-label="Conversations">{now ? <Loaded request={channels} empty={<EmptyState icon={MessagesSquare} title="No conversations yet">Write to a colleague, or start a channel for your team.</EmptyState>}>{() => visible.length ? visible.map((item) => <ChannelRow item={item} now={now} active={item === selected} href={`/messages?channel=${item.channel.id}`} key={item.channel.id} />) : <p className="p-6 text-center text-sm text-soft">{query ? `No conversation matches “${query}”.` : 'No conversations yet.'}</p>}</Loaded> : <ListSkeleton />}</nav>
    </section>
    {selected ? <Conversation item={selected} key={selected.channel.id} onBack={() => router.push('/messages')} /> : <div className="grid flex-1 place-items-center max-md:hidden">{channels.data?.length > 0 && <EmptyState icon={MessagesSquare} title="Choose a conversation">Pick one on the left to read and reply.</EmptyState>}</div>}
  </div>;
}

export default function MessagesPage() { return <Suspense fallback={<div className="panel"><ListSkeleton /></div>}><Messages /></Suspense>; }
