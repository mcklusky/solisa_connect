'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Megaphone, Search, User } from 'lucide-react';
import { ADMINISTRATION, allowed, navigationFor } from './navigation';
import { useAccount, useApi } from './use-api';

const LIMIT = 6;

// Searches what this person can already open: pages, colleagues, announcements and documents.
export default function CommandPalette({ open, onClose }) {
  const ref = useRef(null);
  useEffect(() => { if (open && !ref.current.open) ref.current.showModal(); if (!open && ref.current.open) ref.current.close(); }, [open]);
  return <dialog ref={ref} className="dialog" style={{ '--dialog-width': '38rem', marginTop: 'min(12vh, 6rem)' }} aria-label="Search Solis Connect" onClose={onClose} onMouseDown={(event) => { if (event.target === ref.current) ref.current.close(); }}>{open && <Results onClose={onClose} />}</dialog>;
}

function Results({ onClose }) {
  const account = useAccount(); const router = useRouter(); const listId = useId();
  const [query, setQuery] = useState(''); const [active, setActive] = useState(0);
  const can = (permission) => account?.permissions.includes(permission);
  const people = useApi(can('employees.read') ? '/api/employees' : null);
  const announcements = useApi(can('announcements.read') ? '/api/announcements' : null);
  const documents = useApi('/api/documents');

  const text = query.trim().toLowerCase();
  const matching = (items, words) => text ? items.filter((item) => words(item).filter(Boolean).join(' ').toLowerCase().includes(text)).slice(0, LIMIT) : [];
  const pages = [...navigationFor(account).flatMap((group) => group.items), ...allowed(ADMINISTRATION, account), { href: '/profile', label: 'Profile and settings', icon: User }];
  const groups = [
    ['Go to', (text ? pages.filter(({ label, about }) => `${label} ${about || ''}`.toLowerCase().includes(text)) : pages.slice(0, 11)).map((page) => ({ key: page.href, icon: page.icon, title: page.label, href: page.href }))],
    ['People', matching(people.data || [], (person) => [person.name, person.jobTitle, person.department, person.employeeNumber, person.email]).map((person) => ({ key: person.id, icon: User, title: person.name, detail: [person.jobTitle, person.department].filter(Boolean).join(', '), href: `/directory?q=${encodeURIComponent(person.name)}` }))],
    ['Announcements', matching(announcements.data || [], (item) => [item.title, item.body]).map((item) => ({ key: item.id, icon: Megaphone, title: item.title, href: `/announcements#${item.id}` }))],
    ['Documents', matching(documents.data || [], (item) => [item.title, item.description, item.category]).map((item) => ({ key: item.id, icon: FileText, title: item.title, detail: item.category, href: `/documents?q=${encodeURIComponent(item.title)}` }))]
  ].filter(([, items]) => items.length);
  const flat = groups.flatMap(([, items]) => items);
  const selected = Math.min(active, flat.length - 1);
  const go = (item) => { onClose(); router.push(item.href); };

  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && flat.length) { event.preventDefault(); const next = (selected + step + flat.length) % flat.length; setActive(next); document.getElementById(`${listId}-${flat[next].key}`)?.scrollIntoView({ block: 'nearest' }); }
    if (event.key === 'Enter' && flat[selected]) { event.preventDefault(); go(flat[selected]); }
  }

  return <>
    <div className="flex items-center gap-3 border-b border-line px-4"><Search className="size-5 text-faint" aria-hidden="true" /><input autoFocus className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none" role="combobox" aria-label="Search pages, people, announcements and documents" aria-expanded="true" aria-controls={listId} aria-activedescendant={flat[selected] && `${listId}-${flat[selected].key}`} autoComplete="off" placeholder="Search pages, people, announcements, documents" value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKeyDown} /><button className="btn btn-quiet btn-sm" type="button" onClick={onClose}>Close</button></div>
    <div className="min-h-0 overflow-y-auto p-2" id={listId} role="listbox" aria-label="Results">
      {groups.map(([title, items]) => <div key={title} role="group" aria-label={title}><p className="px-3 pt-3 pb-1 text-[0.8125rem] font-bold text-faint" aria-hidden="true">{title}</p>{items.map((item) => <div className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 ${flat[selected] === item ? 'bg-tint' : ''}`} id={`${listId}-${item.key}`} key={item.key} role="option" aria-selected={flat[selected] === item} onClick={() => go(item)} onMouseMove={() => setActive(flat.indexOf(item))}><item.icon className="size-4.5 flex-none text-faint" aria-hidden="true" /><span className="min-w-0 truncate">{item.title}</span>{item.detail && <span className="ml-auto truncate text-sm text-faint">{item.detail}</span>}</div>)}</div>)}
      {!flat.length && <p className="px-3 py-8 text-center text-sm text-soft">Nothing matches “{query}”.</p>}
    </div>
  </>;
}
