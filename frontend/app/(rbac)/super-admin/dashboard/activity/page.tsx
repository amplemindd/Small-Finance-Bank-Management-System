'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircleIcon } from '@/components/icons/BankingIcons';
import { ActivityIcon, RadioIcon, SearchIcon, ShieldIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { KpiCard } from '@/components/ui/KpiCard';
import { SelectField } from '@/components/ui/SelectField';
import { rbacService } from '@/services/rbacService';
import type { ApiAuditLog, PaginationMeta } from '@/types/superAdmin';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminSystemActivityPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listAuditLogs({
        action: actionFilter.trim() || undefined,
        entity_type: entityFilter || undefined,
        page: 1,
        limit: 50,
      });
      setLogs(res.items ?? []);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load system activity.'));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, entityFilter]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadActivity();
    });
    return () => {
      active = false;
    };
  }, [loadActivity]);

  const loginCount = logs.filter((l) => l.action.includes('LOGIN')).length;
  const securityFlags = logs.filter((l) => l.action.includes('FAIL') || l.action.includes('REJECT')).length;

  const columns: DataTableColumn<ApiAuditLog>[] = [
    {
      key: 'id',
      header: 'Reference',
      render: (r) => <span className="font-mono-code text-xs font-medium text-[#334155]">{formatReferenceId(r.id, 'EVT')}</span>,
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.created_at)}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => <span className="font-medium text-[#0F172A]">{r.users?.username ?? 'System'}</span>,
    },
    { key: 'entity', header: 'Module', render: (r) => formatEntityLabel(r.entity_type) },
    { key: 'action', header: 'Action', render: (r) => <span className="font-medium text-[#0F172A]">{formatActionLabel(r.action)}</span> },
    {
      key: 'severity',
      header: 'Severity',
      render: (r) => (
        <Badge
          tone={
            r.action.includes('FAIL') || r.action.includes('REJECT')
              ? 'warning'
              : r.action.includes('CREATE') || r.action.includes('APPROVED')
              ? 'success'
              : 'primary'
          }
        >
          {r.action.includes('FAIL') || r.action.includes('REJECT') ? 'Warning' : 'Info'}
        </Badge>
      ),
    },
  ];

  return (
    <SuperAdminShell
      breadcrumb="Dashboard · System Activity"
      title="System Activity Stream"
      subtitle="Recent authentication events, access control updates, and administrative actions."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadActivity()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => router.push('/super-admin/operations/audit-logs')}>
            Full Audit Logs
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Activity Load Failed" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Audit Events" value={String(pagination.total)} meta="All recorded events" tone="primary" icon={<ActivityIcon size={17} />} />
        <KpiCard label="Auth Events (loaded)" value={String(loginCount)} meta="Sign-in activity" tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Loaded Records" value={String(logs.length)} meta="Latest 50 max" tone="primary" icon={<ShieldIcon size={17} />} />
        <KpiCard label="Warnings / Rejects" value={String(securityFlags)} meta="From loaded events" tone={securityFlags > 0 ? 'warning' : 'success'} icon={<RadioIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="activity-action-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
              Filter by Action
            </label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="activity-action-search"
                type="search"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                placeholder="Search by action (e.g. Login, Branch, Role, Approval)..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <SelectField
              label="Module"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              options={[
                { label: 'All Modules', value: '' },
                { label: 'Authentication Sessions', value: 'auth_sessions' },
                { label: 'Users', value: 'users' },
                { label: 'Branches', value: 'branches' },
                { label: 'Banking Outlets', value: 'banking_outlets' },
                { label: 'Roles', value: 'ROLE' },
                { label: 'Approval Requests', value: 'approval_requests' },
                { label: 'System Parameters', value: 'system_parameters' },
              ]}
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <Button variant="outline" fullWidth onClick={() => { setActionFilter(''); setEntityFilter(''); }}>
              Reset
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading activity events...</div>
        ) : (
          <DataTable
            data={logs}
            columns={columns}
            rowKey={(r) => r.id}
            pageSize={10}
            emptyMessage="No activity events match the current filter."
          />
        )}
      </section>
    </SuperAdminShell>
  );
}
