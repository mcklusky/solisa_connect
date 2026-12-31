'use client';

import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { Button, FormError, IconButton } from './ui';
import { useAction } from './use-api';

// The native element supplies the focus trap, Escape and inert background. Phones get a bottom sheet from CSS.
export function Dialog({ open, onClose, title, description, drawer = false, width, children }) {
  const ref = useRef(null); const id = useId();
  // When the content is swapped, as from a task to its subtask, the button that did it is gone, so focus moves to the new title.
  useEffect(() => { const element = ref.current; if (open && !element.open) { element.showModal(); element.querySelector('[data-autofocus]')?.focus(); } else if (open && !element.contains(document.activeElement)) element.querySelector('h2').focus(); if (!open && element.open) element.close(); }, [open, title]);
  return <dialog ref={ref} className={`dialog ${drawer ? 'drawer' : ''}`} style={width && { '--dialog-width': width }} aria-labelledby={id} onClose={(event) => { if (event.target === ref.current && open) onClose(); }} onMouseDown={(event) => { if (event.target === ref.current) ref.current.close(); }}>
    {open && <>
      <div className="flex items-start justify-between gap-4 border-b border-line py-3 pr-3 pl-5"><div className="py-1.5"><h2 id={id} tabIndex={-1}>{title}</h2>{description && <p className="mt-0.5 text-sm text-soft">{description}</p>}</div><IconButton label="Close" icon={X} onClick={() => ref.current.close()} /></div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
    </>}
  </dialog>;
}

// Every "new" flow: a button that opens a form, which other screens can link to with ?new=1.
export function CreateDialog(props) { return <Suspense fallback={<Button icon={Plus}>{props.label}</Button>}><CreateDialogContent {...props} /></Suspense>; }
function CreateDialogContent({ label, title = label, description, width, variant, size, icon = Plus, linked = true, children }) {
  const params = useSearchParams();
  const [open, setOpen] = useState(linked && params.has('new'));
  return <><Button icon={icon} variant={variant} size={size} onClick={() => setOpen(true)}>{label}</Button><Dialog open={open} onClose={() => setOpen(false)} title={title} description={description} width={width}>{children(() => setOpen(false))}</Dialog></>;
}

// onSubmit gets the form's values, with empty optional ones left out.
export function Form({ submitLabel, onSubmit, onCancel, children, className = 'grid gap-4' }) {
  const [submit, busy, error] = useAction(onSubmit);
  return <form className={className} onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); submit(Object.fromEntries([...form].filter(([, value]) => value !== '')), form); }}>
    {children}
    <FormError error={error} />
    <div className="mt-1 flex justify-end gap-2 max-sm:flex-col-reverse">{onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}<Button type="submit" busy={busy}>{submitLabel}</Button></div>
  </form>;
}

// request: { title, body, action, danger, run }
export function ConfirmDialog({ request, onClose }) { return <Dialog open={Boolean(request)} onClose={onClose} title={request?.title || ''} width="27rem">{request && <Confirmation {...request} onClose={onClose} />}</Dialog>; }
function Confirmation({ body, action, danger, run, onClose }) {
  const [confirm, busy, error] = useAction(async () => { await run(); onClose(); });
  return <div className="grid gap-4"><p className="text-soft">{body}</p><FormError error={error} /><div className="flex justify-end gap-2 max-sm:flex-col-reverse"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} busy={busy} onClick={confirm}>{action}</Button></div></div>;
}
