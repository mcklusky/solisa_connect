'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, FileImage, FileText, Upload } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { date, fileSize } from '../../../src/components/format';
import { Badge, Button, EmptyState, Field, ListSkeleton, Loaded, PageHeader } from '../../../src/components/ui';
import { useAction, useApi } from '../../../src/components/use-api';

const KINDS = { 'application/pdf': 'PDF', 'image/png': 'PNG image', 'image/jpeg': 'JPEG image', 'text/plain': 'Text file' };

function DocumentRow({ item }) {
  const [download, busy, error] = useAction(async () => { window.location.assign((await apiRequest(`/api/documents/${item.id}/download`)).url); });
  const Icon = item.mimeType.startsWith('image/') ? FileImage : FileText;
  return <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
    <Icon className="mt-0.5 size-5 flex-none text-faint" aria-hidden="true" />
    <div className="min-w-0 flex-1 basis-48"><p className="font-semibold">{item.title}</p>{item.description && <p className="text-sm text-soft">{item.description}</p>}<p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-faint"><Badge>{item.category}</Badge>{KINDS[item.mimeType] || item.mimeType}, {fileSize(item.sizeBytes)}, added {date(item.createdAt)}</p>{error && <p className="mt-2 text-sm font-medium text-bad" role="alert">{error.message}</p>}</div>
    <Button variant="secondary" size="sm" icon={Download} busy={busy} onClick={download} aria-label={`Download ${item.title}`}>Download</Button>
  </li>;
}

function Documents() {
  const documents = useApi('/api/documents'); const params = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || ''); const [category, setCategory] = useState('');
  const categories = [...new Set(documents.data?.map((item) => item.category))].sort();
  const visible = documents.data?.filter((item) => (!category || item.category === category) && `${item.title} ${item.description || ''} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase())) || [];
  return <section className="panel" aria-label="Documents">
    <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1fr_15rem] sm:px-5"><Field label="Search documents" hideLabel type="search" placeholder="Search by title or description" value={query} onChange={(event) => setQuery(event.target.value)} /><Field label="Category" hideLabel as="select" options={[['', 'All categories'], ...categories]} value={category} onChange={(event) => setCategory(event.target.value)} /></div>
    <Loaded request={documents} empty={<EmptyState icon={FileText} title="No documents yet" action={<Button href="/documents/upload" icon={Upload} variant="secondary" size="sm">Upload the first one</Button>}>Policies, rotas and forms will be kept here.</EmptyState>}>{() => visible.length ? <ul className="rows">{visible.map((item) => <DocumentRow item={item} key={item.id} />)}</ul> : <EmptyState icon={FileText} title="Nothing matches">Try another word, or choose all categories.</EmptyState>}</Loaded>
  </section>;
}

export default function DocumentsPage() { return <><PageHeader title="Documents" description="Policies, rotas, forms and guides for all staff."><Button href="/documents/upload" icon={Upload}>Upload</Button></PageHeader><Suspense fallback={<div className="panel"><ListSkeleton /></div>}><Documents /></Suspense></>; }
