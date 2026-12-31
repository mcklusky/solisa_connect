'use client';

import { useState } from 'react';
import DashboardView, { DashboardSkeleton } from './dashboard-view';
import { dayKey } from './format';
import { useNow } from './use-api';

const HOUR = 3_600_000;
const ACCOUNT = { id: 'ama', name: 'Ama Mensah', roles: ['EMPLOYEE'], joinedAt: null, permissions: ['attendance.read', 'attendance.write', 'announcements.read', 'employees.read'] };

function sample(now) {
  const at = (hours) => new Date(now.getTime() + hours * HOUR).toISOString(); const clock = (time, days = 0) => `${dayKey(at(days * 24))}T${time}:00.000Z`;
  const message = (senderName, body, hours) => ({ senderId: senderName, senderName, body, createdAt: at(hours) });
  return {
    attendance: [{ id: 'now', workDate: dayKey(at(-5.4)), checkInAt: at(-5.4), checkOutAt: null }, { id: 'last', workDate: dayKey(at(-48)), checkInAt: clock('07:58', -2), checkOutAt: clock('17:06', -2) }],
    tasks: [{ id: '1', title: 'Confirm weekend night cover', status: 'in_progress', priority: 'urgent', dueAt: clock('16:00') }, { id: '2', title: 'Return the faulty label printer', status: 'todo', priority: 'medium', dueAt: clock('12:00', 2) }, { id: '3', title: 'Update the medicine store door code', status: 'blocked', priority: 'high', dueAt: clock('17:00', 3) }],
    announcements: [{ id: 'a', title: 'Hand hygiene audit starts Monday', body: 'Infection prevention will observe every ward next week. Fill sanitiser points at the start of each shift.', authorName: 'Kwame Boateng', publishedAt: at(-3) }, { id: 'b', title: 'January rota published', body: 'Check your night shifts and raise swaps with your supervisor before Friday.', authorName: 'Kwame Boateng', publishedAt: at(-27), acknowledgedAt: at(-20) }],
    channels: [{ channel: { id: 'er', name: 'Emergency handover' }, unread: 2, lastMessage: message('Yaw Ofori', 'Asking Nursing now, will confirm before 16:00.', -0.3) }, { channel: { id: 'nursing', name: 'Nursing' }, unread: 0, lastMessage: message('Akosua Frimpong', 'Dressing packs moved to store room B.', -7) }, { channel: { id: 'it', name: 'IT and equipment' }, unread: 0, lastMessage: message('Kojo Antwi', 'The front desk printer is back online.', -50) }],
    leave: [{ id: 'l', leaveType: 'annual', startDate: dayKey(at(18 * 24)), endDate: dayKey(at(25 * 24)), status: 'pending' }]
  };
}

function Demo({ now }) {
  const [data, setData] = useState(() => sample(now));
  const change = (key, id, values) => setData((current) => ({ ...current, [key]: current[key].map((item) => item.id === id ? { ...item, ...values } : item) }));
  // Works in the page only: nothing here is sent or saved.
  const record = (action) => setData((current) => ({ ...current, attendance: action === 'check-in' ? [{ id: String(current.attendance.length), workDate: dayKey(now), checkInAt: new Date().toISOString(), checkOutAt: null }, ...current.attendance] : current.attendance.map((item) => item.checkOutAt ? item : { ...item, checkOutAt: new Date().toISOString() }) }));
  return <DashboardView now={now} account={ACCOUNT} attendance={{ data: data.attendance, record }} tasks={{ data: data.tasks, change: (task, values) => change('tasks', task.id, values) }} announcements={{ data: data.announcements, acknowledge: async (item) => change('announcements', item.id, { acknowledgedAt: new Date().toISOString() }) }} channels={{ data: data.channels }} leave={{ data: data.leave }} />;
}

export default function DemoDashboard() { const now = useNow(); return now ? <Demo now={now} /> : <DashboardSkeleton />; }
