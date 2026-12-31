'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { apiRequest } from './api-request';

// One shared copy of each GET response. Screens show the last known data at once and refresh it behind the scenes,
// which matters on slow connections. It lives in memory only: signing out reloads the page and clears it.
const store = new Map();
const latest = new Map();
const listeners = new Set();
const EMPTY = { loading: true };

function write(path, change) { store.set(path, { ...store.get(path), ...change }); listeners.forEach((listener) => listener()); }
function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }

export function reload(path) {
  const request = apiRequest(path);
  latest.set(path, request);
  write(path, { loading: true });
  // A slower, older response must not replace a newer one.
  const settle = (change) => { if (latest.get(path) === request) { latest.delete(path); write(path, { ...change, loading: false }); } };
  return request.then((data) => settle({ data, error: null }), (error) => settle({ error }));
}

// Applies a change to data already on screen, without another request.
export function patch(path, change) { const { data } = store.get(path) || {}; if (data !== undefined) write(path, { data: change(data) }); }

export function useApiState(path) { return useSyncExternalStore(subscribe, () => store.get(path) || EMPTY, () => EMPTY); }

export function useApi(path) {
  const state = useApiState(path);
  useEffect(() => { if (path && !latest.has(path)) reload(path); }, [path]);
  return { ...state, reload: () => reload(path), update: (change) => patch(path, change) };
}

// For screens that other people change too: loads again on a timer while the tab is visible.
export function useRefresh(path, milliseconds) {
  useEffect(() => { const timer = setInterval(() => { if (document.visibilityState === 'visible') reload(path); }, milliseconds); return () => clearInterval(timer); }, [path, milliseconds]);
}

export const ACCOUNT = '/api/employees/me';
// The workspace shell loads the account; everything inside it only reads it.
export const useAccount = () => useApiState(ACCOUNT).data;

// Runs one request at a time and keeps its error next to the form that caused it.
export function useAction(action) {
  const [state, setState] = useState({ busy: false, error: null });
  async function run(...args) {
    setState({ busy: true, error: null });
    try { const result = await action(...args); setState({ busy: false, error: null }); return result; } catch (error) { setState({ busy: false, error }); return undefined; }
  }
  return [run, state.busy, state.error];
}

const subscribeToClock = (listener) => { const timer = setInterval(listener, 15_000); return () => clearInterval(timer); };
// Null while rendering on the server, then the current time to the nearest half minute.
export function useNow() {
  const time = useSyncExternalStore(subscribeToClock, () => Math.floor(Date.now() / 30_000) * 30_000, () => null);
  return time && new Date(time);
}
