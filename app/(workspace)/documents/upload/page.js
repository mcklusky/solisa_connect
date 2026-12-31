'use client';

import { useRouter } from 'next/navigation';
import { apiRequest } from '../../../../src/components/api-request';
import { Form } from '../../../../src/components/dialog';
import { fileSize } from '../../../../src/components/format';
import { toast } from '../../../../src/components/toast';
import { Field, PageHeader } from '../../../../src/components/ui';
import { useApi } from '../../../../src/components/use-api';

const MAX_BYTES = 10 * 1024 * 1024;

export default function UploadDocumentPage() {
  const router = useRouter(); const documents = useApi('/api/documents');
  const categories = [...new Set(documents.data?.map((item) => item.category))].sort();
  async function upload({ file, title, category, description }) {
    if (file.size > MAX_BYTES) throw new Error(`This file is ${fileSize(file.size)}. The limit is 10 MB.`);
    const { uploadUrl, key } = await apiRequest('/api/uploads/presign', 'POST', { filename: file.name, contentType: file.type, contentLength: file.size });
    const stored = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': file.type }, body: file }).catch(() => null);
    if (!stored?.ok) throw new Error('The file did not finish uploading. Check your connection and try again.');
    await apiRequest('/api/documents', 'POST', { title: title || file.name, category, description, storageKey: key, mimeType: file.type, sizeBytes: file.size });
    toast('Document uploaded'); router.push('/documents');
  }
  return <>
    <PageHeader title="Upload a document" description="Everyone who can sign in will be able to find and download it. Do not upload patient records." />
    <section className="panel max-w-2xl p-5 sm:p-6"><Form submitLabel="Upload document" onSubmit={upload} onCancel={() => router.push('/documents')}>
      <Field label="File" type="file" name="file" accept="application/pdf,image/jpeg,image/png,text/plain" hint="PDF, JPEG, PNG or text, up to 10 MB." required />
      <Field label="Title" name="title" minLength={2} maxLength={180} hint="Leave empty to use the file name." />
      <Field label="Category" name="category" list="document-categories" minLength={2} maxLength={80} hint="Pick an existing category if one fits." required /><datalist id="document-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>
      <Field label="Description" as="textarea" name="description" maxLength={1000} />
    </Form></section>
  </>;
}
