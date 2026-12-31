'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from 'react';

export default function ThemeToggle() { const [dark, setDark] = useState(false); useEffect(() => { const saved = localStorage.getItem('solis-theme'); const prefers = window.matchMedia('(prefers-color-scheme: dark)').matches; const enabled = saved ? saved === 'dark' : prefers; setDark(enabled); document.documentElement.dataset.theme = enabled ? 'dark' : 'light'; }, []); function toggle() { const next = !dark; setDark(next); localStorage.setItem('solis-theme', next ? 'dark' : 'light'); document.documentElement.dataset.theme = next ? 'dark' : 'light'; } return <button aria-label="Toggle dark mode" className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 whitespace-nowrap" onClick={toggle}>{dark ? '☀ Light' : '☾ Dark'}</button>; }
