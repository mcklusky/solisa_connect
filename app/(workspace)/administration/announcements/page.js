'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Megaphone, Pin, Send } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { AUDIENCES, useAnnouncements } from '../../../../src/components/announcements';
import { Form } from '../../../../src/components/dialog';
import { inSentence, people, when } from '../../../../src/components/format';
import { toast } from '../../../../src/components/toast';
import { Badge, EmptyState, Field, ListSkeleton, Loaded, PageHeader, Panel } from '../../../../src/components/ui';
import { useNow } from '../../../../src/components/use-api';

// "department" is left out: announcements do not store which department, so nobody in one would receive it.
const OPTIONS = [['company', 'Everyone at Solis'], ['management', 'Management only'], ['hr', 'Human Resources only']];

export default function ManageAnnouncementsPage() {
  const announcements = useAnnouncements(); const now = useNow(); const [published, setPublished] = useState(0);
  async function publish({ title, body, audience, pinned }) { await apiRequest('/api/announcements', 'POST', { title, body, audience, pinned: Boolean(pinned) }); setPublished((count) => count + 1); toast('Announcement published'); announcements.reload(); }
  return <>
    <PageHeader title="Publish announcements" description="It appears straight away, and everyone it is for gets a notification." />
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel title="New announcement"><Form className="grid gap-4 p-4 sm:p-5" key={published} submitLabel="Publish now" onSubmit={publish}>
        <Field label="Title" name="title" minLength={3} maxLength={180} required />
        <Field label="Message" as="textarea" name="body" rows={8} minLength={3} maxLength={10000} hint="Start with what people need to do and by when." required />
        <Field label="Who is it for" as="select" name="audience" options={OPTIONS} required />
        <label className="flex items-start gap-3"><input className="check mt-0.5" type="checkbox" name="pinned" /><span><span className="block font-semibold">Pin to the top</span><span className="block text-sm text-soft">Keeps it above newer announcements.</span></span></label>
      </Form></Panel>
      <Panel title="Published" action={<Link className="link text-sm" href="/announcements">View as staff</Link>}>{now ? <Loaded request={announcements} empty={<EmptyState icon={Megaphone} title="Nothing published yet" />}>{(items) => <ul className="rows">{items.map((item) => <li className="px-4 py-3.5 sm:px-5" key={item.id}><p className="flex items-start justify-between gap-3 font-semibold">{item.title}{item.pinned && <Badge tone="warn" icon={Pin}>Pinned</Badge>}</p><p className="flex items-center gap-1.5 text-sm text-soft"><Send className="size-3.5 flex-none text-faint" aria-hidden="true" />{AUDIENCES[item.audience]}, {inSentence(when(item.publishedAt, now))}</p>{item.acknowledgements !== undefined && <p className="text-sm text-soft">{item.acknowledgements ? `${people(item.acknowledgements)} acknowledged` : 'Nobody has acknowledged it yet'}</p>}</li>)}</ul>}</Loaded> : <ListSkeleton />}</Panel>
    </div>
  </>;
}
