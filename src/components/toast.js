'use client';

import { useSyncExternalStore } from 'react';
import { CircleCheck, TriangleAlert } from 'lucide-react';

let current = null; let timer;
const listeners = new Set();
function show(next) { current = next; listeners.forEach((listener) => listener()); }
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };

// For confirming that something worked. A problem belongs next to the control that caused it; pass "failed" only when that control has already moved on.
export function toast(message, failed = false) { clearTimeout(timer); show({ message, failed, id: Date.now() }); timer = setTimeout(() => show(null), failed ? 8000 : 4500); }

// A manual popover joins the top layer, so the message is also visible above an open dialog.
const reveal = (element) => { element?.showPopover?.(); };
export function Toaster() {
  const item = useSyncExternalStore(subscribe, () => current, () => null); const Icon = item?.failed ? TriangleAlert : CircleCheck;
  return <div role="status">{item && <p className="toast" key={item.id} popover="manual" ref={reveal}><Icon className="size-4.5 flex-none" aria-hidden="true" />{item.message}</p>}</div>;
}
