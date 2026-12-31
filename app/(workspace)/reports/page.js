'use client';

import { useState } from 'react';
import { ChevronDown, ClipboardList } from 'lucide-react';
import { apiRequest } from '../../../src/components/api-request';
import { CreateDialog, Form } from '../../../src/components/dialog';
import { date, dayKey, inSentence, when } from '../../../src/components/format';
import { toast } from '../../../src/components/toast';
import { EmptyState, Field, ListSkeleton, Loaded, PageHeader } from '../../../src/components/ui';
import { useApi, useNow } from '../../../src/components/use-api';

// Templates made before fields existed have none, so they get one open question.
const FREE_TEXT = [{ label: 'Report', type: 'textarea', required: true }];
const fieldsOf = (template) => { const { fields } = JSON.parse(template.schemaJson); return fields?.length ? fields : FREE_TEXT; };
const CONTROL = { textarea: { as: 'textarea' }, number: { type: 'number', step: 'any' }, text: {} };

function ReportForm({ templates, onSubmit, onClose }) {
  const [templateId, setTemplateId] = useState(templates[0].id); const fields = fieldsOf(templates.find((template) => template.id === templateId));
  return <Form submitLabel="Submit report" onCancel={onClose} onSubmit={async (_, form) => { await onSubmit({ templateId, reportDate: form.get('reportDate'), data: Object.fromEntries(fields.map(({ label }, index) => [label, form.get(`field-${index}`)])) }); onClose(); }}>
    <div className="grid gap-4 sm:grid-cols-[1fr_11rem]"><Field label="Report" as="select" options={templates.map((template) => [template.id, template.department ? `${template.name} (${template.department})` : template.name])} value={templateId} onChange={(event) => setTemplateId(event.target.value)} required /><Field label="For the day" type="date" name="reportDate" defaultValue={dayKey(new Date())} max={dayKey(new Date())} required /></div>
    {fields.map((field, index) => <Field key={`${templateId}-${field.label}`} label={field.label} name={`field-${index}`} required={Boolean(field.required)} maxLength={field.type === 'number' ? undefined : 5000} {...CONTROL[field.type]} />)}
  </Form>;
}

export default function ReportsPage() {
  const reports = useApi('/api/reports'); const templates = useApi('/api/report-templates'); const now = useNow();
  const submit = async (values) => { const report = await apiRequest('/api/reports', 'POST', values); reports.update((items) => [report, ...items]); toast('Report submitted'); };
  return <>
    <PageHeader title="Reports" description="Submit your department’s reports and look back at the ones you sent."><CreateDialog label="Submit a report">{(close) => <Loaded request={templates} rows={2} empty={<EmptyState icon={ClipboardList} title="No report templates yet">A manager needs to set up a report before anyone can submit it.</EmptyState>}>{(items) => <ReportForm templates={items} onSubmit={submit} onClose={close} />}</Loaded>}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Your reports">{now ? <Loaded request={reports} empty={<EmptyState icon={ClipboardList} title="No reports yet">Reports you submit are kept here.</EmptyState>}>{(items) => <div className="rows">{items.map((report) => <details className="group" key={report.id}><summary className="flex list-none items-center justify-between gap-4 px-4 py-4 hover:bg-sunken sm:px-5 [&::-webkit-details-marker]:hidden"><span><span className="block font-semibold">{report.templateName}</span><span className="block text-sm text-soft">For {date(report.reportDate)}. Submitted {inSentence(when(report.createdAt, now))}</span></span><ChevronDown className="size-4 flex-none text-faint transition-transform group-open:rotate-180" aria-hidden="true" /></summary><dl className="grid gap-3 px-4 pb-5 sm:px-5">{Object.entries(JSON.parse(report.dataJson)).map(([label, value]) => <div key={label}><dt className="text-sm text-faint">{label}</dt><dd className="max-w-[70ch] whitespace-pre-wrap">{String(value ?? '') || 'Not filled in'}</dd></div>)}</dl></details>)}</div>}</Loaded> : <ListSkeleton />}</section>
  </>;
}
