'use client';

import { CircleAlert, RotateCw } from 'lucide-react';
import { Button, EmptyState } from '../src/components/ui';

export default function RootError({ retry }) { return <main className="grid min-h-dvh place-items-center p-6"><div className="panel w-full max-w-lg" role="alert"><EmptyState icon={CircleAlert} title="Solis Connect could not load" action={<Button icon={RotateCw} onClick={() => retry()}>Try again</Button>}>Check your connection. If it keeps happening, tell the IT helpdesk.</EmptyState></div></main>; }
