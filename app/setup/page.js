import Link from 'next/link';
import Logo from '../../src/components/logo';
import { Badge } from '../../src/components/ui';

export const metadata = { title: 'Developer setup · Solis Connect' };

const STEPS = [
  ['Database', 'Point DATABASE_URL at a Neon PostgreSQL database, then run npm run db:migrate.', ['DATABASE_URL']],
  ['Sign-in', 'Set the secrets and the site address, then create the first administrator with npm run db:seed.', ['AUTH_SECRET', 'NEXTAUTH_URL']],
  ['Documents', 'Set the private S3 bucket and its credentials. Without them, uploads and downloads say that storage is not configured.', ['AWS_REGION', 'AWS_S3_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']],
  ['Live messages', 'Optional. Without a key, messages still work and refresh every 15 seconds.', ['ABLY_API_KEY']]
];

export default function SetupPage() {
  return <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
    <Logo className="w-28 dark:hidden" /><Logo onDark className="hidden w-28 dark:block" />
    <h1 className="mt-8 text-3xl">Set up Solis Connect</h1><p className="mt-2 max-w-[60ch] text-soft">For developers. Complete these in order in your .env.local file or your hosting settings.</p>
    <ol className="panel rows mt-8">{STEPS.map(([title, description, variables], index) => <li className="flex gap-4 p-5" key={title}><span className="grid size-8 flex-none place-items-center rounded-lg bg-tint font-bold text-primary">{index + 1}</span><div className="min-w-0"><h2>{title}</h2><p className="mt-1 text-soft">{description}</p><p className="mt-3 flex flex-wrap gap-1.5">{variables.map((variable) => <Badge key={variable}>{variable}</Badge>)}</p></div></li>)}</ol>
    <Link className="link mt-8 inline-block" href="/demo">Look around with sample data</Link>
  </main>;
}
