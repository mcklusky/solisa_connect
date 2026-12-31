import Image from 'next/image';
import Logo from '../src/components/logo';
import { Button } from '../src/components/ui';
import preview from '../public/brand/product-preview.png';

export const metadata = { title: 'Solis Connect' };

export default function HomePage() {
  return <main className="brand-panel min-h-dvh overflow-hidden" data-theme="dark">
    <header className="mx-auto flex max-w-[84rem] items-center justify-between px-5 py-5 sm:px-10"><Logo onDark priority className="w-24 sm:w-28" /><Button href="/login" variant="secondary">Sign in</Button></header>
    <section className="mx-auto max-w-[84rem] px-5 pt-8 pb-12 sm:px-10 lg:pt-14">
      <h1 className="max-w-[24ch] text-4xl leading-[1.08] font-bold tracking-tight text-rail-ink sm:text-6xl">The working day at Solis Hospital, in one place.</h1><p className="mt-6 max-w-[52ch] text-lg">Attendance, notices, team channels, tasks, leave and IT help for everyone who works here, on any phone or computer.</p><div className="mt-8 flex flex-wrap gap-3"><Button href="/login" size="lg">Sign in to Solis Connect</Button><Button href="/demo" size="lg" variant="secondary">Look around with sample data</Button></div>
    </section>
    <figure className="mx-auto max-w-[84rem] px-5 pb-16 sm:px-10"><Image className="h-auto w-full rounded-xl border border-rail-active shadow-(--shadow)" src={preview} sizes="(max-width: 84rem) 100vw, 84rem" alt="The Today screen: a check-in button above a 24-hour strip of the shift, with tasks, announcements and messages below" /><figcaption className="mt-3 text-sm">The Today screen with sample data.</figcaption></figure>
  </main>;
}
