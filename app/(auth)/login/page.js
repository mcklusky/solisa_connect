import Link from 'next/link';
import HospitalClock from '../../../src/components/hospital-clock';
import LoginForm from '../../../src/components/login-form';
import Logo from '../../../src/components/logo';

export const metadata = { title: 'Sign in · Solis Connect' };

export default function LoginPage() {
  return <main className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
    <section className="brand-panel flex flex-col justify-between gap-8 px-6 py-5 sm:px-10 lg:px-16 lg:py-14" data-theme="dark">
      <Logo onDark priority className="w-24 lg:w-44" />
      <div className="max-lg:hidden"><p className="max-w-[16ch] text-4xl leading-[1.12] font-bold tracking-tight text-balance text-rail-ink xl:text-5xl">Your shift, your team and your notices, in one place.</p><p className="mt-5 max-w-[46ch] text-lg">Check in when you arrive, see what needs you today, and reach any department.</p></div>
      <div className="max-lg:hidden"><HospitalClock /></div>
    </section>
    <section className="flex items-start justify-center bg-surface px-6 py-10 sm:px-10 lg:items-center">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl">Sign in to Solis Connect</h1>
        <p className="mt-2 mb-7 text-soft">Use your Solis work email.</p>
        <LoginForm />
        <p className="mt-6 border-t border-line pt-5 text-sm text-soft">New here, or forgotten your password? Ask Human Resources or the IT helpdesk to set you up. <Link className="link" href="/demo">Look around with sample data</Link></p>
      </div>
    </section>
  </main>;
}
