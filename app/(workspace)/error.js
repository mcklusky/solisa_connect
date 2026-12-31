'use client';

import { CircleAlert, RotateCw } from 'lucide-react';
import { Button, EmptyState } from '../../src/components/ui';

export default function WorkspaceError({ retry }) { return <div className="panel" role="alert"><EmptyState icon={CircleAlert} title="This page stopped working" action={<Button icon={RotateCw} onClick={() => retry()}>Try again</Button>}>Your saved work is safe. If it keeps happening, tell the IT helpdesk what you were doing.</EmptyState></div>; }
