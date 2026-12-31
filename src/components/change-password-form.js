'use client';

import { useState } from 'react';
import { apiRequest } from './api-request';
import { Form } from './dialog';
import { toast } from './toast';
import { Field } from './ui';

export default function ChangePasswordForm({ required }) {
  const [saved, setSaved] = useState(0);
  async function submit({ currentPassword, newPassword, confirmPassword }) {
    if (newPassword !== confirmPassword) throw new Error('The new passwords do not match.');
    await apiRequest('/api/employees/me/password', 'POST', { currentPassword, newPassword });
    if (required) { window.location.reload(); return; } // the shell must re-read the account to unlock the rest of the app
    setSaved((count) => count + 1); toast('Password changed');
  }
  return <Form key={saved} className="grid gap-4" submitLabel={required ? 'Save and continue' : 'Change password'} onSubmit={submit}>
    <Field label={required ? 'Temporary password' : 'Current password'} name="currentPassword" type="password" autoComplete="current-password" required />
    <Field label="New password" name="newPassword" type="password" autoComplete="new-password" minLength={12} hint="At least 12 characters. A short sentence works well." required />
    <Field label="New password again" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required />
  </Form>;
}
