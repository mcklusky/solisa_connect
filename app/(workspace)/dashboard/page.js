'use client';

import { useAnnouncements } from '../../../src/components/announcements';
import DashboardView, { DashboardSkeleton } from '../../../src/components/dashboard-view';
import { useAttendance } from '../../../src/components/shift';
import { useTasks } from '../../../src/components/tasks';
import { ErrorState } from '../../../src/components/ui';
import { ACCOUNT, reload, useApi, useApiState, useNow } from '../../../src/components/use-api';

export default function DashboardPage() {
  const now = useNow(); const { data: account, error } = useApiState(ACCOUNT);
  const can = (permission) => account?.permissions.includes(permission);
  const props = {
    attendance: useAttendance(can('attendance.read')), tasks: useTasks(), announcements: useAnnouncements(can('announcements.read')), channels: useApi('/api/channels'), leave: useApi('/api/leave'),
    audit: useApi(can('roles.manage') ? '/api/audit-logs' : null), networks: useApi(can('office_networks.manage') ? '/api/office-networks' : null)
  };
  if (!account && error) return <div className="panel"><ErrorState error={error} onRetry={() => reload(ACCOUNT)} /></div>;
  if (!now || !account) return <DashboardSkeleton />;
  return <DashboardView now={now} account={account} {...props} announcements={can('announcements.read') ? props.announcements : { data: [] }} audit={can('roles.manage') ? props.audit : null} networks={can('office_networks.manage') ? props.networks : null} />;
}
