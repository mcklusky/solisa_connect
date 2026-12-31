'use client';

import { useState } from 'react';
import { ListChecks } from 'lucide-react';
import { CreateDialog, Dialog } from '../../../src/components/dialog';
import { byDue, dueState, listed, TaskDetails, TaskForm, TaskRow, useTasks } from '../../../src/components/tasks';
import { EmptyState, ListSkeleton, Loaded, PageHeader, Tabs } from '../../../src/components/ui';
import { useAccount, useNow } from '../../../src/components/use-api';

const VIEWS = { open: (task) => task.status !== 'done', blocked: (task) => task.status === 'blocked', done: (task) => task.status === 'done' };
const GROUPS = [['Overdue', ['overdue']], ['Today', ['today']], ['Later', ['soon', 'later']], ['No date', ['none']]];
const EMPTY = { open: ['Nothing to do', 'Add a task to keep track of something you need to finish.'], blocked: ['Nothing is blocked', 'Set a task to Blocked when you are waiting on someone.'], done: ['Nothing finished yet', 'Completed tasks move here.'] };

export default function TasksPage() {
  const tasks = useTasks(); const now = useNow(); const account = useAccount();
  const [view, setView] = useState('open'); const [openId, setOpenId] = useState(null);
  const selected = tasks.data?.find((task) => task.id === openId);
  const rows = tasks.data && listed(tasks.data, account?.id);
  const total = (key) => rows?.filter(VIEWS[key]).length;
  const open = ({ id }) => setOpenId(id);
  const row = (task) => <TaskRow task={task} items={tasks.data} now={now} key={task.id} onChange={tasks.change} onOpen={open} />;
  return <>
    <PageHeader title="Tasks" description="Everything you have to do, from your projects and your own list. Only you can see tasks you add here."><CreateDialog label="New task">{(close) => <TaskForm onSave={tasks.create} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Tasks">
      <div className="border-b border-line p-2"><Tabs label="Show" value={view} onChange={setView} options={[['open', 'Open', total('open')], ['blocked', 'Blocked', total('blocked')], ['done', 'Done', total('done')]]} /></div>
      {now ? <Loaded request={tasks}>{() => {
        const visible = rows.filter(VIEWS[view]).sort(byDue(now));
        if (!visible.length) return <EmptyState icon={ListChecks} title={EMPTY[view][0]}>{EMPTY[view][1]}</EmptyState>;
        if (view !== 'open') return <div className="rows">{visible.map(row)}</div>;
        return GROUPS.map(([title, states]) => [title, visible.filter((task) => states.includes(dueState(task, now)))]).filter(([, group]) => group.length).map(([title, group]) => <section key={title}><h2 className="border-b border-line bg-sunken px-4 py-2 text-[0.8125rem] text-soft not-first:border-t sm:px-5">{title}</h2><div className="rows">{group.map(row)}</div></section>);
      }}</Loaded> : <ListSkeleton />}
    </section>
    <Dialog drawer open={Boolean(selected)} onClose={() => setOpenId(null)} title={selected?.title || ''}>{selected && <TaskDetails task={selected} tasks={tasks} onOpen={open} key={selected.id} />}</Dialog>
  </>;
}
