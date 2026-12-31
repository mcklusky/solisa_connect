'use client';

import { Laptop } from 'lucide-react';
import { DataTable } from '../../../src/components/data-table';
import { date, sentence } from '../../../src/components/format';
import { Badge, Button, EmptyState, Loaded, PageHeader } from '../../../src/components/ui';
import { useApi } from '../../../src/components/use-api';

const COLUMNS = [
  { label: 'Equipment', lead: true, render: (asset) => <><span className="block font-semibold text-ink">{asset.assetType}</span><span>{asset.makeModel}</span></> },
  { label: 'Asset tag', render: (asset) => <span className="tabular-nums">{asset.assetTag}</span> },
  { label: 'Serial number', render: (asset) => asset.serialNumber },
  { label: 'Given to you', render: (asset) => asset.issuedAt && date(asset.issuedAt) },
  { label: 'Status', render: (asset) => <Badge tone="info">{sentence(asset.status)}</Badge> },
  { label: 'Actions', actions: true, render: (asset) => <Button variant="quiet" size="sm" href={`/helpdesk?new=1&asset=${encodeURIComponent(asset.assetTag)}`} aria-label={`Report a problem with ${asset.assetTag}`}>Report a problem</Button> }
];

export default function AssetsPage() {
  const assets = useApi('/api/assets');
  return <><PageHeader title="My equipment" description="Hospital property in your care." /><section className="panel overflow-hidden" aria-label="Equipment"><Loaded request={assets} empty={<EmptyState icon={Laptop} title="Nothing is assigned to you">Laptops, phones and badges appear here once IT records them in your name.</EmptyState>}>{(items) => <DataTable caption="Equipment assigned to you" columns={COLUMNS} rows={items} />}</Loaded></section></>;
}
