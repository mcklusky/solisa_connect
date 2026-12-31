'use client';

import { useState } from 'react';
import { Button } from './ui';

const BATCH = 50;

// Columns: { label, render, lead, actions, minor }. On a phone each row becomes a small card: the lead cell is its title,
// and the other cells show their column label. Minor columns only appear when there is room for them.
// The explicit roles keep it a table when CSS changes the display.
export function DataTable({ caption, columns, rows, rowKey = (row) => row.id }) {
  const [limit, setLimit] = useState(BATCH);
  const minor = (column) => column.minor ? 'max-lg:hidden!' : undefined;
  return <>
    <table className="table" role="table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup"><tr role="row">{columns.map((column) => <th key={column.label} scope="col" role="columnheader" className={minor(column)}>{column.actions ? <span className="sr-only">{column.label}</span> : column.label}</th>)}</tr></thead>
      <tbody role="rowgroup">{rows.slice(0, limit).map((row) => <tr key={rowKey(row)} role="row">{columns.map((column) => { const content = column.render(row); return <td key={column.label} role="cell" className={minor(column)} data-label={column.lead || column.actions ? undefined : column.label} data-lead={column.lead || undefined} data-actions={column.actions || undefined} data-empty={content ? undefined : true}>{content || <span className="text-faint">None</span>}</td>; })}</tr>)}</tbody>
    </table>
    {rows.length > limit && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-soft"><span role="status">Showing {limit} of {rows.length}</span><Button variant="secondary" size="sm" onClick={() => setLimit(limit + BATCH)}>Show more</Button></div>}
  </>;
}
