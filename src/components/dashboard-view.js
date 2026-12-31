'use client';

import Link from 'next/link';
import { CalendarDays, Check, Circle, ClipboardList, LifeBuoy, ListChecks, Megaphone, MessagesSquare, Plus, TriangleAlert, Upload, Users } from 'lucide-react';
import { Acknowledge } from './announcements';
import { auditAction, auditDetail } from './audit';
import { dateRange, daysBetween, inSentence, longDate, minutesOfDay, plural, relativeDay, time, when } from './format';
import { ShiftStatus } from './shift';
import { byDue, dueState, listed, TaskRow } from './tasks';
import { Avatar, Button, EmptyState, Loaded, PageHeader, Panel } from './ui';

const greeting = (now) => { const hour = minutesOfDay(now) / 60; return hour < 4 || hour >= 17 ? 'Good evening' : hour < 12 ? 'Good morning' : 'Good afternoon'; };
const firstName = (name) => name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s/i, '').split(' ')[0];

const SHORTCUTS = [['/tasks?new=1', 'Add a task', Plus], ['/leave?new=1', 'Request leave', CalendarDays], ['/helpdesk?new=1', 'Report an IT problem', LifeBuoy], ['/reports?new=1', 'Submit a report', ClipboardList], ['/documents/upload', 'Upload a document', Upload]];

// "2 tasks are due, 1 announcement to acknowledge and 3 unread messages." Only what is known and above zero.
function Summary({ tasks, announcements, channels, now }) {
  const due = tasks.data?.filter((task) => ['overdue', 'today'].includes(dueState(task, now))).length;
  const waiting = announcements.data?.filter((item) => !item.acknowledgedAt).length;
  const unread = channels.data?.reduce((total, channel) => total + channel.unread, 0);
  const parts = [due && ['/tasks', `${plural(due, 'task')} due`], waiting && ['/announcements', `${plural(waiting, 'announcement')} to acknowledge`], unread && ['/messages', `${plural(unread, 'unread message')}`]].filter(Boolean);
  if ([due, waiting, unread].includes(undefined) && !parts.length) return <span className="skeleton mt-1 inline-block h-4 w-64 max-w-full align-middle" />;
  if (!parts.length) return <>Nothing is waiting for you.</>;
  return <>You have {parts.map(([href, text], index) => <span key={href}>{index > 0 && (index === parts.length - 1 ? ' and ' : ', ')}<Link className="link" href={href}>{text}</Link></span>)}.</>;
}

function FirstSteps({ account, attendance, announcements, channels, now }) {
  const isNew = account.roles?.includes('NEW_EMPLOYEE') || (account.joinedAt && daysBetween(account.joinedAt, now) <= 30);
  if (!isNew || !attendance.data || !channels.data) return null;
  const steps = [
    [true, 'Choose your own password', '/profile'],
    [attendance.data.length > 0, 'Check in at the hospital', '/attendance'],
    [announcements.data?.every((item) => item.acknowledgedAt) ?? true, 'Read and acknowledge the current announcements', '/announcements'],
    [channels.data.some(({ lastMessage }) => lastMessage), 'Join a conversation with your team', '/messages']
  ];
  const done = steps.filter(([complete]) => complete).length;
  if (done === steps.length) return null;
  return <Panel title="Your first steps" action={<span className="text-sm text-soft">{done} of {steps.length} done</span>}><ul className="grid gap-1 p-3 sm:grid-cols-2">{steps.map(([complete, label, href]) => <li key={label}>{complete ? <span className="flex items-center gap-2.5 px-2 py-2 text-faint"><Check className="size-4.5 flex-none text-ok" aria-hidden="true" />{label}<span className="sr-only">, done</span></span> : <Link className="flex items-center gap-2.5 rounded-lg px-2 py-2 font-semibold hover:bg-sunken" href={href}><Circle className="size-4.5 flex-none text-line-strong" aria-hidden="true" />{label}</Link>}</li>)}</ul></Panel>;
}

// A conversation someone opened but never wrote in is not worth showing to the other person.
export const isStarted = ({ channel, lastMessage }) => channel.channelType !== 'direct' || Boolean(lastMessage);

export function ChannelRow({ item, now, href, active }) {
  const { channel, lastMessage, unread } = item;
  return <Link className={`flex items-start gap-3 px-4 py-3 transition-colors sm:px-5 ${active ? 'bg-tint' : 'hover:bg-sunken'}`} href={href} aria-current={active ? 'true' : undefined}>
    {channel.channelType === 'direct' ? <Avatar name={channel.name} /> : <span className="grid size-9 flex-none place-items-center rounded-lg bg-sunken text-soft"><Users className="size-4.5" aria-hidden="true" /></span>}
    <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-3"><span className={`truncate ${unread ? 'font-bold' : 'font-semibold'}`}>{channel.name}</span>{lastMessage && <span className="flex-none text-[0.8125rem] text-faint">{when(lastMessage.createdAt, now).replace(/,.*/, '')}</span>}</span>
      <span className="flex items-center justify-between gap-3"><span className={`truncate text-sm ${unread ? 'text-ink' : 'text-soft'}`}>{lastMessage ? `${firstName(lastMessage.senderName)}: ${lastMessage.body}` : 'No messages yet'}</span>{unread > 0 && <span className="count flex-none">{unread}<span className="sr-only"> unread</span></span>}</span></span>
  </Link>;
}

export default function DashboardView({ now, account, attendance, tasks, announcements, channels, leave, audit, networks }) {
  const can = (permission) => account.permissions.includes(permission);
  const mine = { ...tasks, data: tasks.data && listed(tasks.data, account.id) };
  const open = mine.data?.filter((task) => task.status !== 'done').sort(byDue(now)) || [];
  const marks = open.filter((task) => task.dueAt && ['overdue', 'today'].includes(dueState(task, now)) && daysBetween(now, task.dueAt) === 0).map((task) => ({ key: task.id, at: minutesOfDay(task.dueAt), label: `Task due ${time(task.dueAt)}: ${task.title}` }));
  const upcoming = [
    ...open.filter((task) => dueState(task, now) === 'soon').map((task) => ({ key: task.id, at: task.dueAt, title: task.title, detail: `${relativeDay(task.dueAt, now)}, ${time(task.dueAt)}`, href: '/tasks', icon: ListChecks })),
    ...(leave.data || []).filter((item) => item.status !== 'rejected' && daysBetween(now, item.endDate) >= 0).map((item) => ({ key: item.id, at: item.startDate, title: `${item.leaveType[0].toUpperCase()}${item.leaveType.slice(1)} leave`, detail: `${dateRange(item.startDate, item.endDate)}, ${item.status}`, href: '/leave', icon: CalendarDays }))
  ].sort((a, b) => new Date(a.at) - new Date(b.at)).slice(0, 5);
  const noNetwork = networks?.data && !networks.data.some((network) => network.active);

  return <>
    <PageHeader title={`${greeting(now)}, ${firstName(account.name)}`} tabTitle="Today" description={<Summary tasks={mine} announcements={announcements} channels={channels} now={now} />} />
    <div className="grid gap-5">
      {noNetwork && <p className="flex items-start gap-3 rounded-xl bg-warn-tint px-4 py-3 text-warn sm:px-5"><TriangleAlert className="mt-0.5 size-5 flex-none" aria-hidden="true" /><span><strong>Nobody can check in.</strong> No branch is switched on. <Link className="font-bold underline underline-offset-3" href="/administration/networks">Set one up</Link></span></p>}
      {can('attendance.read') && <section className="panel px-4 py-5 sm:px-6" aria-label="Your shift today"><p className="mb-4 text-sm font-semibold text-soft">{longDate(now)}</p><ShiftStatus attendance={attendance} now={now} canRecord={can('attendance.write')} marks={marks} /></section>}
      <FirstSteps account={account} attendance={attendance} announcements={announcements} channels={channels} now={now} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid gap-5">
          <Panel title="Tasks" action={<Link className="link text-sm" href="/tasks">All tasks</Link>}>
            <Loaded request={tasks} rows={3}>{() => open.length ? <div className="rows">{open.slice(0, 5).map((task) => <TaskRow task={task} items={tasks.data} now={now} onChange={tasks.change} key={task.id} />)}</div> : <EmptyState icon={ListChecks} title="No open tasks" action={<Button href="/tasks?new=1" variant="secondary" size="sm" icon={Plus}>Add a task</Button>} />}</Loaded>
          </Panel>
          {can('announcements.read') && <Panel title="Announcements" action={<Link className="link text-sm" href="/announcements">All announcements</Link>}>
            <Loaded request={announcements} rows={3} empty={<EmptyState icon={Megaphone} title="No announcements">Notices from the hospital will appear here.</EmptyState>}>{(items) => <div className="rows">{items.slice(0, 3).map((item) => <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5" key={item.id}><div className="min-w-0 basis-64 grow"><Link className="font-semibold hover:text-primary hover:underline" href={`/announcements#${item.id}`}>{item.title}</Link><p className="line-clamp-1 text-sm text-soft">{item.body}</p><p className="text-[0.8125rem] text-faint">{item.authorName}, {inSentence(when(item.publishedAt, now))}</p></div><Acknowledge item={item} onAcknowledge={announcements.acknowledge} size="sm" /></div>)}</div>}</Loaded>
          </Panel>}
        </div>
        <div className="grid gap-5">
          <Panel title="Messages" action={<Link className="link text-sm" href="/messages">All messages</Link>}>
            <Loaded request={{ ...channels, data: channels.data?.filter(isStarted) }} rows={3} empty={<EmptyState icon={MessagesSquare} title="No conversations yet" action={<Button href="/messages?new=1" variant="secondary" size="sm" icon={Plus}>Start a channel</Button>} />}>{(items) => <div className="rows">{items.slice(0, 4).map((item) => <ChannelRow item={item} now={now} href={`/messages?channel=${item.channel.id}`} key={item.channel.id} />)}</div>}</Loaded>
          </Panel>
          {upcoming.length > 0 && <Panel title="Coming up"><ul className="rows">{upcoming.map((item) => <li key={item.key}><Link className="flex gap-3 px-4 py-3 hover:bg-sunken sm:px-5" href={item.href}><item.icon className="mt-0.5 size-4.5 flex-none text-faint" aria-hidden="true" /><span className="min-w-0"><span className="block font-semibold">{item.title}</span><span className="block text-sm text-soft">{item.detail}</span></span></Link></li>)}</ul></Panel>}
          <Panel title="Shortcuts"><ul className="p-2">{SHORTCUTS.map(([href, label, Icon]) => <li key={href}><Link className="flex min-h-10 items-center gap-3 rounded-lg px-3 font-semibold text-primary hover:bg-tint max-md:min-h-11" href={href}><Icon className="size-4.5" aria-hidden="true" />{label}</Link></li>)}</ul></Panel>
        </div>
      </div>
      {audit && <Panel title="Recent administration" action={<Link className="link text-sm" href="/administration/audit">Audit log</Link>}>
        <Loaded request={audit} rows={3} empty={<EmptyState title="No changes recorded yet" />}>{(logs) => <ul className="rows">{logs.slice(0, 4).map((log) => <li className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5" key={log.id}><span className="min-w-0"><span className="font-semibold">{log.actorName || 'System'}</span> <span className="text-soft">{auditAction(log.action).replace(/^./, (letter) => letter.toLowerCase())}</span><span className="block truncate text-sm text-faint">{auditDetail(log)}</span></span><span className="flex-none text-[0.8125rem] text-faint">{when(log.createdAt, now)}</span></li>)}</ul>}</Loaded>
      </Panel>}
    </div>
  </>;
}

export function DashboardSkeleton() { return <div className="grid gap-5" role="status"><span className="sr-only">Loading</span><span className="skeleton h-8 w-72 max-w-full" /><span className="skeleton h-52" /><div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]"><span className="skeleton h-72" /><span className="skeleton h-72" /></div></div>; }
