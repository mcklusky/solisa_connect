'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';

export default function LoginForm() { const [error, setError] = useState(''); const [busy, setBusy] = useState(false); async function submit(event) { event.preventDefault(); setBusy(true); setError(''); const form = new FormData(event.currentTarget); const result = await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirect: true, callbackUrl: '/dashboard' }); if (result?.error) { setError('Unable to sign in with those credentials.'); setBusy(false); } } return <form className="mt-6 space-y-4" onSubmit={submit}>{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<input className="w-full rounded-lg border border-slate-300 px-3 py-2" name="email" type="email" placeholder="Work email" required /><input className="w-full rounded-lg border border-slate-300 px-3 py-2" name="password" type="password" placeholder="Password" required /><button className="w-full rounded-lg bg-blue-800 px-4 py-2.5 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</button></form>; }
