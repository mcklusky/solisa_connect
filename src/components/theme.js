'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'solis-theme';
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();
function subscribe(listener) { listeners.add(listener); const media = systemDark(); const follow = () => { if (saved() === 'system') apply('system'); }; media.addEventListener('change', follow); return () => { listeners.delete(listener); media.removeEventListener('change', follow); }; }
function saved() { try { const value = localStorage.getItem(KEY); return value === 'dark' || value === 'light' ? value : 'system'; } catch { return 'system'; } }
function apply(theme) { document.documentElement.dataset.theme = theme === 'system' ? (systemDark().matches ? 'dark' : 'light') : theme; }

export function setTheme(theme) {
  try { if (theme === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, theme); } catch { /* private browsing: applies to this visit only */ }
  apply(theme); listeners.forEach((listener) => listener());
}
export const useTheme = () => useSyncExternalStore(subscribe, saved, () => 'system');
