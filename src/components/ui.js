import { useId } from 'react';
import Link from 'next/link';
import { CircleAlert, LockKeyhole, RotateCw, WifiOff } from 'lucide-react';

export function Button({ variant = 'primary', size, icon: Icon, busy, href, className = '', children, ...props }) {
  const classes = `btn btn-${variant} ${size ? `btn-${size}` : ''} ${className}`;
  const content = <>{busy ? <span className="spinner" aria-hidden="true" /> : Icon && <Icon aria-hidden="true" />}{children}</>;
  if (href) return <Link className={classes} href={href} {...props}>{content}</Link>;
  return <button className={classes} type="button" {...props} aria-busy={busy || undefined} disabled={busy || props.disabled}>{content}</button>;
}

export function IconButton({ label, icon: Icon, className = '', ...props }) {
  return <button className={`btn btn-icon ${className}`} type="button" aria-label={label} title={label} {...props}><Icon aria-hidden="true" /></button>;
}

// Options are values or [value, label] pairs.
export function Field({ label, hint, as: Control = 'input', options, className = '', hideLabel = false, autoFocus, ...props }) {
  const id = useId();
  return <div className={className}>
    <label className={hideLabel ? 'sr-only' : 'label'} htmlFor={id}>{label}{!props.required && !hideLabel && !props.readOnly && <span className="font-normal text-faint"> (optional)</span>}</label>
    <Control className="input" id={id} data-autofocus={autoFocus || undefined} aria-describedby={hint ? `${id}-hint` : undefined} {...props}>{options?.map((option) => { const [value, text] = [option].flat(); return <option key={value} value={value}>{text ?? value}</option>; })}</Control>
    {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
  </div>;
}

export function Badge({ tone, icon: Icon, children }) { return <span className={`badge ${tone ? `badge-${tone}` : ''}`}>{Icon && <Icon aria-hidden="true" />}{children}</span>; }

const HUES = [235, 160, 60, 20, 300];
export function Avatar({ name = '', className = 'size-9 text-[0.8125rem]' }) {
  const words = name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s/i, '').split(' ').filter(Boolean);
  const hue = HUES[[...name].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % HUES.length];
  return <span className={`grid flex-none place-items-center rounded-lg font-bold ${className}`} style={{ background: `oklch(var(--avatar-l) 0.045 ${hue})`, color: `oklch(var(--avatar-ink-l) 0.08 ${hue})` }} aria-hidden="true">{((words[0]?.[0] || '') + (words.length > 1 ? words.at(-1)[0] : '')).toUpperCase()}</span>;
}

// The <title> lives here so every screen names itself in the browser tab and to screen readers.
export function PageHeader({ title, tabTitle = title, description, children }) {
  return <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
    <title>{`${tabTitle} · Solis Connect`}</title>
    <div className="min-w-0"><h1>{title}</h1>{description && <p className="mt-1 max-w-[65ch] text-soft">{description}</p>}</div>
    {children && <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">{children}</div>}
  </header>;
}

export function Panel({ title, action, className = '', children }) {
  return <section className={`panel min-w-0 ${className}`}>
    {title && <div className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-5"><h2>{title}</h2>{action}</div>}
    {children}
  </section>;
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return <div className="flex flex-col items-center px-6 py-10 text-center">{Icon && <Icon className="mb-3 size-7 text-faint" strokeWidth={1.5} aria-hidden="true" />}<p className="font-bold">{title}</p>{children && <p className="mt-1 max-w-[46ch] text-sm text-soft">{children}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}

export function ListSkeleton({ rows = 4 }) {
  return <div className="rows" role="status"><span className="sr-only">Loading</span>{Array.from({ length: rows }, (_, index) => <div className="flex items-center gap-3 px-4 py-4 sm:px-5" key={index}><span className="skeleton size-9 flex-none" /><span className="grid flex-1 gap-2"><span className="skeleton h-3.5" style={{ width: `${58 - index * 7}%` }} /><span className="skeleton h-3 w-1/4" /></span></div>)}</div>;
}

export function ErrorState({ error, onRetry }) {
  if (error.code === 'PASSWORD_CHANGE_REQUIRED') return null; // the shell is already taking them to choose one
  const [Icon, title] = error.status === 0 ? [WifiOff, 'No connection'] : error.status === 403 ? [LockKeyhole, 'You do not have access to this'] : [CircleAlert, 'This could not be loaded'];
  return <div role="alert"><EmptyState icon={Icon} title={title} action={onRetry && error.status !== 403 && <Button variant="secondary" size="sm" icon={RotateCw} onClick={onRetry}>Try again</Button>}>{error.status === 403 ? 'Ask an administrator if your role should include it.' : error.message}</EmptyState></div>;
}

// Shows the loading, error and empty states of a request, then its data. Data already on screen survives a failed refresh.
export function Loaded({ request, empty, rows, children }) {
  const { data, error, reload } = request;
  if (data === undefined) return error ? <ErrorState error={error} onRetry={reload} /> : <ListSkeleton rows={rows} />;
  if (empty && Array.isArray(data) && !data.length) return empty;
  return children(data);
}

export function FormError({ error }) { return error ? <p className="flex items-start gap-2 rounded-lg bg-bad-tint px-3 py-2.5 text-sm font-medium text-bad" role="alert"><CircleAlert className="mt-0.5 size-4 flex-none" aria-hidden="true" />{error.message}</p> : null; }

export function Tabs({ label, options, value, onChange }) {
  return <div className="flex gap-1 overflow-x-auto" role="group" aria-label={label}>{options.map(([key, text, total]) => <button className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm whitespace-nowrap transition-colors max-md:min-h-11 ${value === key ? 'bg-tint font-bold text-primary' : 'font-medium text-soft hover:bg-sunken'}`} key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}{total !== undefined && <span className="font-medium tabular-nums">{total}</span>}</button>)}</div>;
}
