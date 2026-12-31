import { MapPinOff } from 'lucide-react';
import { Button, EmptyState } from '../src/components/ui';

export default function NotFound() { return <main className="grid min-h-dvh place-items-center p-6"><title>Page not found · Solis Connect</title><div className="panel w-full max-w-lg"><h1 className="sr-only">Page not found</h1><EmptyState icon={MapPinOff} title="There is no page here" action={<Button href="/dashboard">Go to Today</Button>}>The link may be old, or the address may have a typing mistake.</EmptyState></div></main>; }
