'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MessagesSquare, SendHorizontal, Users } from 'lucide-react';
import { apiRequest } from './api-request';
import { dayKey, people, relativeDay, time } from './format';
import Members from './members';
import { Avatar, Button, EmptyState, FormError, Loaded } from './ui';
import { patch, useAccount, useAction, useApi, useNow } from './use-api';

const POLL_MS = 15_000;

// Live over Ably when it is configured and connected. Otherwise the messages are fetched again on a timer, and the header says so.
function useDelivery(channelId, { onMessage, refresh }) {
  const [state, setState] = useState({ live: false, online: 0 });
  const handlers = useRef({ onMessage, refresh });
  useEffect(() => { handlers.current = { onMessage, refresh }; });
  useEffect(() => {
    let client; let timer; let stopped = false;
    const poll = () => { setState({ live: false, online: 0 }); timer ??= setInterval(() => { if (document.visibilityState === 'visible') handlers.current.refresh(); }, POLL_MS); };
    async function connect() {
      const token = await fetch('/api/realtime/token').catch(() => null);
      if (stopped) return;
      if (!token?.ok) { poll(); return; }
      const { default: Ably } = await import('ably');
      if (stopped) return;
      client = new Ably.Realtime({ authUrl: '/api/realtime/token' });
      const channel = client.channels.get(`channel:${channelId}`);
      const countOnline = () => channel.presence.get().then((members) => { if (!stopped) setState((current) => ({ ...current, online: new Set(members.map((member) => member.clientId)).size })); }).catch(() => undefined);
      channel.subscribe('message', ({ data }) => handlers.current.onMessage(data)).catch(() => undefined);
      channel.presence.subscribe(countOnline).catch(() => undefined);
      channel.presence.enter().then(countOnline).catch(() => undefined);
      client.connection.on(({ current }) => {
        if (stopped) return;
        if (current !== 'connected') { if (['disconnected', 'suspended', 'failed'].includes(current)) poll(); return; }
        clearInterval(timer); timer = undefined; setState((previous) => ({ ...previous, live: true })); handlers.current.refresh(); // catch up on anything missed
      });
    }
    connect();
    return () => { stopped = true; clearInterval(timer); client?.close(); };
  }, [channelId]);
  return state;
}

function Messages({ items, account, now }) {
  return <ol className="grid">{items.map((message, index) => {
    const previous = items[index - 1]; const newDay = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
    const grouped = !newDay && previous.senderId === message.senderId && new Date(message.createdAt) - new Date(previous.createdAt) < 5 * 60_000;
    const mine = message.senderId === account?.id;
    return <li key={message.id}>
      {newDay && <p className="my-4 flex items-center gap-3 text-[0.8125rem] font-semibold text-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{relativeDay(message.createdAt, now)}</p>}
      <div className={`flex gap-3 rounded-lg px-2 py-1 ${grouped ? '' : 'mt-3'}`}>
        {grouped ? <span className="w-9 flex-none" /> : <Avatar name={message.senderName} />}
        <div className="min-w-0 flex-1">{!grouped && <p className="flex items-baseline gap-2"><strong>{mine ? 'You' : message.senderName}</strong><time className="text-[0.8125rem] text-faint" dateTime={message.createdAt}>{time(message.createdAt)}</time></p>}<p className="max-w-[70ch] whitespace-pre-wrap wrap-anywhere">{message.body}</p></div>
      </div>
    </li>;
  })}</ol>;
}

function Composer({ channel, onSent }) {
  const [draft, setDraft] = useState('');
  const [send, busy, error] = useAction(async () => { const message = await apiRequest(`/api/channels/${channel.id}/messages`, 'POST', { body: draft }); setDraft(''); onSent(message); });
  const submit = (event) => { event.preventDefault(); if (draft.trim() && !busy) send(); };
  // On a touch keyboard Enter makes a new line; the button sends.
  const onKeyDown = (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) submit(event); };
  return <form className="grid gap-2 border-t border-line p-3 sm:px-5" onSubmit={submit}>
    <FormError error={error} />
    <div className="flex items-end gap-2"><textarea className="input field-sizing-content max-h-40 min-h-11! resize-none" rows={1} aria-label={`Message ${channel.name}`} placeholder={`Message ${channel.name}`} maxLength={5000} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} /><Button type="submit" icon={SendHorizontal} busy={busy} disabled={!draft.trim()} className="min-h-11">Send</Button></div>
  </form>;
}

export default function Conversation({ item, onBack }) {
  const { channel, membership, members, unread, ended } = item; const direct = channel.channelType === 'direct';
  const path = `/api/channels/${channel.id}/messages`;
  const account = useAccount(); const now = useNow(); const messages = useApi(path); const [showMembers, setShowMembers] = useState(false);
  function add(message) {
    messages.update((items) => items.some(({ id }) => id === message.id) ? items : [...items, message]);
    patch('/api/channels', (channels) => channels.map((entry) => entry.channel.id === channel.id ? { ...entry, lastMessage: message, unread: message.senderId === account?.id ? entry.unread : entry.unread + 1 } : entry));
  }
  const { live, online } = useDelivery(channel.id, { onMessage: add, refresh: messages.reload });
  const newest = messages.data?.at(-1)?.id;
  useEffect(() => {
    if (!newest || document.visibilityState !== 'visible') return;
    apiRequest(`/api/channels/${channel.id}/read`, 'POST').then(() => patch('/api/channels', (channels) => channels.map((entry) => entry.channel.id === channel.id ? { ...entry, unread: 0 } : entry))).catch(() => undefined);
  }, [channel.id, newest, unread]);

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={channel.name}>
    <header className="flex min-h-16 items-center gap-2 border-b border-line px-3 sm:px-5">
      <button className="btn btn-icon -ml-1 md:hidden" type="button" aria-label="All conversations" onClick={onBack}><ArrowLeft aria-hidden="true" /></button>
      <div className="min-w-0 flex-1"><h2 className="truncate">{channel.name}</h2><p className="flex items-center gap-1.5 truncate text-[0.8125rem] text-faint">{live ? <><span className="size-2 flex-none rounded-full bg-ok" aria-hidden="true" />Live{online > 0 && `, ${online} online now`}</> : 'Updates every 15 seconds'}</p></div>
      {!direct && <Button variant="secondary" size="sm" icon={Users} onClick={() => setShowMembers(true)} aria-label={`${people(members)} in this channel`}>{members}</Button>}
    </header>
    {/* Reversed so the newest message stays in view without scripted scrolling. */}
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-2 py-3 sm:px-4" tabIndex={0} role="log" aria-label={direct ? `Messages with ${channel.name}` : `Messages in ${channel.name}`}><div>{now && <Loaded request={messages} rows={5} empty={<EmptyState icon={MessagesSquare} title="No messages yet">{members === 1 ? 'Only you are here so far. Add people, then say what this channel is for.' : 'Send the first message.'}</EmptyState>}>{(items) => <Messages items={items} account={account} now={now} />}</Loaded>}</div></div>
    {ended ? <p className="border-t border-line px-5 py-4 text-center text-sm text-soft">{channel.name} no longer has an account, so they cannot read new messages.</p> : <Composer channel={channel} onSent={add} key={channel.id} />}
    <Members kind="channel" group={channel} admin={membership.role === 'admin'} open={showMembers} onClose={() => setShowMembers(false)} />
  </section>;
}
