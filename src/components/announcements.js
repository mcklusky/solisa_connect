'use client';

import { useState } from 'react';
import { Check, Pin } from 'lucide-react';
import { apiRequest } from './api-request';
import { inSentence, people, when } from './format';
import { Badge, Button } from './ui';
import { useAction, useApi } from './use-api';

export const AUDIENCES = { company: 'Everyone', management: 'Management', hr: 'Human resources', department: 'Department' };

export function useAnnouncements(enabled = true) {
  const request = useApi(enabled ? '/api/announcements' : null);
  return { ...request, acknowledge: async (item) => { await apiRequest(`/api/announcements/${item.id}/acknowledge`, 'POST'); request.update((items) => items.map((entry) => entry.id === item.id ? { ...entry, acknowledgedAt: new Date().toISOString(), ...(entry.acknowledgements !== undefined && { acknowledgements: entry.acknowledgements + 1 }) } : entry)); } };
}

export function Acknowledge({ item, onAcknowledge, size }) {
  const [acknowledge, busy, error] = useAction(() => onAcknowledge(item));
  if (item.acknowledgedAt) return <span className="flex items-center gap-1.5 text-sm font-semibold text-ok"><Check className="size-4" aria-hidden="true" />Acknowledged</span>;
  return <span className="flex flex-wrap items-center gap-3"><Button variant="secondary" size={size} busy={busy} onClick={acknowledge} aria-label={`Acknowledge: ${item.title}`}>Acknowledge</Button>{error && <span className="text-sm text-bad" role="alert">{error.message}</span>}</span>;
}

const LONG = 420;
export function Announcement({ item, now, onAcknowledge }) {
  const [expanded, setExpanded] = useState(false); const long = item.body.length > LONG;
  return <article className="scroll-mt-20 px-4 py-5 target:bg-tint/40 sm:px-6" id={item.id}>
    <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg">{item.title}</h2><span className="flex gap-1.5">{item.pinned && <Badge tone="warn" icon={Pin}>Pinned</Badge>}{item.audience !== 'company' && <Badge tone="info">{AUDIENCES[item.audience]}</Badge>}</span></div>
    <p className="mt-0.5 text-sm text-faint">{item.authorName}, <time dateTime={item.publishedAt}>{inSentence(when(item.publishedAt, now))}</time></p>
    <p className="mt-3 max-w-[70ch] whitespace-pre-wrap">{long && !expanded ? `${item.body.slice(0, LONG).trimEnd()}…` : item.body}</p>
    {long && <button className="link mt-2 text-sm" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Read all'}</button>}
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><Acknowledge item={item} onAcknowledge={onAcknowledge} size="sm" />{item.acknowledgements !== undefined && <span className="text-sm text-faint">{people(item.acknowledgements)} acknowledged</span>}</div>
  </article>;
}
