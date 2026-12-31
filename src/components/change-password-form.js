'use client';

import { useState } from 'react';
import { apiRequest } from './api-request';

export default function ChangePasswordForm({ required }) {
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const element = event.currentTarget; const form = new FormData(element);
    if (form.get('newPassword') !== form.get('confirmPassword')) { setMessage('The new passwords do not match.'); return; }
    setBusy(true); setMessage('');
    try {
      await apiRequest('/api/employees/me/password', 'POST', { currentPassword: form.get('currentPassword'), newPassword: form.get('newPassword') });
      if (required) { window.location.reload(); return; } // the shell must re-read the account to unlock the rest of the app
      element.reset(); setMessage('Password changed.');
    } catch (error) { setMessage(error.message); }
    setBusy(false);
  }
  const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal'; const label = 'block text-sm font-semibold text-slate-700';
  return <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-semibold text-slate-900">{required ? 'Choose your own password to continue' : 'Change password'}</h2><form className="mt-4 max-w-md space-y-4" onSubmit={submit}><label className={label}>{required ? 'Temporary password' : 'Current password'}<input className={field} name="currentPassword" type="password" autoComplete="current-password" required /></label><label className={label}>New password (at least 12 characters)<input className={field} name="newPassword" type="password" autoComplete="new-password" minLength={12} required /></label><label className={label}>Repeat new password<input className={field} name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required /></label><button className="rounded-lg bg-blue-800 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">Save password</button><p className="text-sm text-slate-600" role="status">{message}</p></form></section>;
}
