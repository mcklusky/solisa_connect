'use client';

import { useState } from 'react';
import { ClipboardPen, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../../src/components/api-request';
import { CreateDialog, Form } from '../../../../src/components/dialog';
import { plural } from '../../../../src/components/format';
import { toast } from '../../../../src/components/toast';
import { Badge, Button, EmptyState, Field, IconButton, Loaded, PageHeader } from '../../../../src/components/ui';
import { useAccount, useApi } from '../../../../src/components/use-api';

const TYPES = [['text', 'Short text'], ['textarea', 'Long text'], ['number', 'Number']];

function TemplateForm({ departments, onSubmit, onClose }) {
  const [rows, setRows] = useState([1]);
  function submit({ name, departmentId }, form) { return onSubmit({ name, departmentId, schema: { fields: rows.map((row) => ({ label: form.get(`label-${row}`), type: form.get(`type-${row}`), required: form.has(`required-${row}`) })) } }); }
  return <Form submitLabel="Create template" onSubmit={submit} onCancel={onClose}>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Name" name="name" minLength={3} maxLength={160} placeholder="Ward end of day" required autoFocus /><Field label="Department" as="select" name="departmentId" options={[['', 'All departments'], ...departments.map((department) => [department.id, department.name])]} /></div>
    <fieldset className="grid gap-3"><legend className="label">Questions</legend>
      {rows.map((row, index) => <div className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_9rem_auto_auto]" key={row}>
        <Field className="max-sm:col-span-2" label={`Question ${index + 1}`} hideLabel name={`label-${row}`} placeholder="Patients seen" maxLength={120} required />
        <Field className="max-sm:col-span-2" label={`Answer type for question ${index + 1}`} hideLabel as="select" name={`type-${row}`} options={TYPES} />
        <label className="flex items-center gap-2 px-1 text-sm"><input className="check" type="checkbox" name={`required-${row}`} defaultChecked />Required</label>
        <IconButton label={`Remove question ${index + 1}`} icon={Trash2} disabled={rows.length === 1} onClick={() => setRows(rows.filter((item) => item !== row))} />
      </div>)}
      <Button className="justify-self-start" variant="quiet" size="sm" icon={Plus} disabled={rows.length >= 40} onClick={() => setRows([...rows, Math.max(...rows) + 1])}>Add a question</Button>
    </fieldset>
  </Form>;
}

export default function ReportTemplatesPage() {
  const templates = useApi('/api/report-templates'); const account = useAccount(); const { data: departments = [] } = useApi(account?.permissions.includes('departments.read') ? '/api/departments' : null);
  async function create(values, close) { await apiRequest('/api/report-templates', 'POST', values); await templates.reload(); close(); toast('Template created'); }
  return <>
    <PageHeader title="Report templates" description="Each template is a set of questions staff answer when they submit a report."><CreateDialog label="New template" width="44rem">{(close) => <TemplateForm departments={departments} onSubmit={(values) => create(values, close)} onClose={close} />}</CreateDialog></PageHeader>
    <section className="panel" aria-label="Report templates"><Loaded request={templates} empty={<EmptyState icon={ClipboardPen} title="No templates yet">Create one so staff can start submitting reports.</EmptyState>}>{(items) => <ul className="rows">{items.map((template) => { const fields = JSON.parse(template.schemaJson).fields || []; return <li className="flex items-start justify-between gap-4 px-4 py-4 sm:px-5" key={template.id}><div className="min-w-0"><p className="font-semibold">{template.name}</p><p className="text-sm text-soft">{fields.length ? `${plural(fields.length, 'question')}: ${fields.map((field) => field.label).join(', ')}` : 'One open question'}</p></div><Badge>{template.department || 'All departments'}</Badge></li>; })}</ul>}</Loaded></section>
  </>;
}
