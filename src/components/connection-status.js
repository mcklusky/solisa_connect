'use client';

import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(listener) { window.addEventListener('online', listener); window.addEventListener('offline', listener); return () => { window.removeEventListener('online', listener); window.removeEventListener('offline', listener); }; }

export default function ConnectionStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return <div role="status">{!online && <p className="flex items-center justify-center gap-2 bg-warn-tint px-4 py-2 text-center text-sm font-semibold text-warn"><WifiOff className="size-4 flex-none" aria-hidden="true" />You are offline. Nothing you submit will be saved until you reconnect.</p>}</div>;
}
