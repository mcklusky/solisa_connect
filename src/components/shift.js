'use client';

import { LogIn, LogOut } from 'lucide-react';
import { apiRequest } from './api-request';
import DayBand, { shiftLabel } from './day-band';
import { dayKey, duration, minutesOfDay, relativeDay, time } from './format';
import { currentPosition } from './position';
import { toast } from './toast';
import { Button, FormError } from './ui';
import { useAction, useApi } from './use-api';

const HOUR = 3_600_000;
const HISTORY = '/api/attendance/history';
// The server closes a shift only within 24 hours of its start, so an older open record is a forgotten check-out.
export const isOpen = (record, now) => Boolean(record.checkInAt) && !record.checkOutAt && now - new Date(record.checkInAt) < 24 * HOUR;
// Accra is UTC all year, so its midnight is UTC midnight.
export const minutesFrom = (day, value) => (new Date(value) - Date.parse(`${day}T00:00:00Z`)) / 60_000;

// The device is asked where it is only when the server needs that, so a branch known by its internet address never prompts.
async function submit(action) {
  const send = (payload) => apiRequest(`/api/attendance/${action}`, 'POST', payload);
  try { await send(); } catch (error) { if (error.code !== 'LOCATION_REQUIRED') throw error; await send({ location: await currentPosition() }); }
}

export function useAttendance(enabled) {
  const request = useApi(enabled ? HISTORY : null);
  const [record, busy, error] = useAction(async (action) => { await submit(action); await request.reload(); toast(action === 'check-in' ? 'Checked in' : 'Checked out'); });
  return { ...request, record, busy, actionError: error };
}

export function ShiftStatus({ attendance, now, canRecord, marks = [] }) {
  const { data = [], busy, actionError } = attendance;
  const today = dayKey(now); const open = data.find((record) => isOpen(record, now)); const last = data.find((record) => record.checkOutAt);
  const loading = attendance.data === undefined && !attendance.error;
  const bars = data.filter((record) => record.checkInAt && (record.checkOutAt || isOpen(record, now))).map((record) => ({ start: minutesFrom(today, record.checkInAt), end: minutesFrom(today, record.checkOutAt || now), open: !record.checkOutAt, label: `Shift, ${shiftLabel(record)}` })).filter((bar) => bar.end > 0);
  const status = loading ? 'Loading your shift…' : attendance.error ? 'Your shift could not be loaded' : open ? `On shift since ${time(open.checkInAt)}` : 'Not checked in';
  const detail = loading || attendance.error ? '' : open ? `${duration(now - new Date(open.checkInAt))} so far` : last ? `Last shift: ${relativeDay(last.checkInAt, now)}, ${shiftLabel(last)}` : 'Your first check-in will appear here';
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div role="status"><p className="font-bold">{status}</p><p className="min-h-5 text-sm text-soft">{detail}</p></div>
      {canRecord && !loading && (open
        ? <Button variant="secondary" size="lg" icon={LogOut} busy={busy} onClick={() => attendance.record('check-out')} className="max-sm:w-full">Check out</Button>
        : <Button size="lg" icon={LogIn} busy={busy} onClick={() => attendance.record('check-in')} className="max-sm:w-full">Check in</Button>)}
    </div>
    {actionError && <div className="mt-3"><FormError error={actionError} /></div>}
    <div className="mt-4 sm:mt-1"><DayBand bars={bars} marks={marks} now={minutesOfDay(now)} summary={`Today from midnight to midnight. ${status}. ${bars.map((bar) => bar.label).join('. ')} ${marks.map((mark) => mark.label).join('. ')}`} /></div>
    {(bars.length > 0 || marks.length > 0) && <p className="mt-2 flex gap-5 text-[0.8125rem] text-faint" aria-hidden="true">{bars.length > 0 && <span className="flex items-center gap-2"><span className="h-2.5 w-4 rounded-sm bg-primary" />Your shift</span>}{marks.length > 0 && <span className="flex items-center gap-2"><span className="size-2.5 rotate-45 rounded-[2px] bg-ink" />Task due</span>}</p>}
  </div>;
}
