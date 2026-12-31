'use client';

import { Clock } from 'lucide-react';
import DayBand, { shiftLabel } from '../../../src/components/day-band';
import { duration, longDate, shortDate, time } from '../../../src/components/format';
import { isOpen, minutesFrom, ShiftStatus, useAttendance } from '../../../src/components/shift';
import { Badge, EmptyState, ListSkeleton, Loaded, PageHeader, Panel } from '../../../src/components/ui';
import { useAccount, useNow } from '../../../src/components/use-api';

function Shift({ record, now }) {
  const open = isOpen(record, now); const start = minutesFrom(record.workDate, record.checkInAt); const end = record.checkOutAt || open ? minutesFrom(record.workDate, record.checkOutAt || now) : start;
  const missing = !record.checkOutAt && !open;
  return <li className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6 md:grid-cols-[7.5rem_minmax(0,1fr)_8rem_6.5rem]">
    <span className="font-semibold">{shortDate(record.checkInAt)}</span>
    <div className="max-md:order-last max-md:col-span-2"><DayBand compact hours={36} bars={[{ start, end, open, label: shiftLabel(record) }]} summary={missing ? `Checked in at ${time(record.checkInAt)}, no check-out` : `Shift from ${shiftLabel(record)}`} /></div>
    <span className="text-soft tabular-nums max-md:col-start-1">{time(record.checkInAt)} to {record.checkOutAt ? time(record.checkOutAt) : open ? 'now' : 'unknown'}</span>
    <span className="text-right tabular-nums max-md:col-start-2">{missing ? <Badge tone="warn">No check-out</Badge> : open ? <Badge tone="ok">On shift</Badge> : duration(new Date(record.checkOutAt) - new Date(record.checkInAt))}</span>
  </li>;
}

export default function AttendancePage() {
  const now = useNow(); const account = useAccount(); const attendance = useAttendance(true);
  return <>
    <PageHeader title="Attendance" description="Check in and out at the hospital. Your location is checked when you press the button, and at no other time. Nothing is recorded while you are offline." />
    <div className="grid gap-5">
      {now ? <section className="panel px-4 py-5 sm:px-6" aria-label="Today"><p className="mb-4 text-sm font-semibold text-soft">{longDate(now)}</p><ShiftStatus attendance={attendance} now={now} canRecord={account?.permissions.includes('attendance.write')} /></section> : <span className="skeleton h-52" />}
      <Panel title="Recent shifts">{now ? <Loaded request={attendance} empty={<EmptyState icon={Clock} title="No shifts yet">Your check-ins and check-outs will be listed here.</EmptyState>}>{(records) => <>
        <div className="hidden grid-cols-[7.5rem_minmax(0,1fr)_8rem_6.5rem] gap-x-5 border-b border-line bg-sunken px-6 py-2 text-[0.8125rem] font-semibold text-soft md:grid" aria-hidden="true"><span>Started</span><span className="flex justify-between tabular-nums">{['00:00', '06:00', '12:00', '18:00', '00:00', '06:00', '12:00'].map((label, index) => <span className={index % 2 ? 'max-lg:hidden' : undefined} key={index}>{label}</span>)}</span><span>Times</span><span className="text-right">Length</span></div>
        <ul className="rows">{records.filter((record) => record.checkInAt).map((record) => <Shift record={record} now={now} key={record.id} />)}</ul>
      </>}</Loaded> : <ListSkeleton />}</Panel>
    </div>
  </>;
}
