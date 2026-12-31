'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Field, FormError } from './ui';
import { useAction } from './use-api';

export default function LoginForm() {
  const router = useRouter(); const [visible, setVisible] = useState(false); const [signedIn, setSignedIn] = useState(false);
  const [submit, busy, error] = useAction(async (form) => {
    const result = await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirect: false }).catch(() => null);
    if (!result?.ok) throw new Error(result?.error === 'TOO_MANY_ATTEMPTS' ? 'Too many failed attempts. Wait 15 minutes, or ask an administrator to reset your password.' : result ? 'That email and password do not match. Check both and try again.' : 'Unable to reach the server. Check your connection and try again.');
    setSignedIn(true); router.push('/dashboard');
  });
  return <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); submit(new FormData(event.currentTarget)); }}>
    <Field label="Work email" name="email" type="email" autoComplete="username" required />
    <div className="relative"><Field label="Password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required /><button className="btn btn-quiet btn-sm absolute -top-1.5 right-0" type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}{visible ? 'Hide' : 'Show'}<span className="sr-only"> password</span></button></div>
    <FormError error={error} />
    <Button type="submit" size="lg" busy={busy || signedIn} className="mt-1 w-full">{busy || signedIn ? 'Signing in…' : 'Sign in'}</Button>
  </form>;
}
