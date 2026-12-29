'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { StructuredDetailsCard } from '@/components/rbac/super-admin/StructuredDetailsCard';
import { DownloadIcon, SearchIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SelectField } from '@/components/ui/SelectField';
import { rbacService } from '@/services/rbacService';
import type { ApiAuditLog, PaginationMeta } from '@/types/superAdmin';
import { exportToCsv, extractApiError, formatActionLabel, formatCount, formatDateTime, formatEntityLabel, formatReferenceId } from '@/utils/superAdminHelpers';

function AuditLogsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState(searchParams.get('q') || '');
  const [entityFilter, setEntityFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [detailLog, setDetailLog] = useState<ApiAuditLog | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listAuditLogs({
        action: actionFilter.trim() || undefined,
        entity_type: entityFilter || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        page,
        limit: 20,
      });
      setLogs(res.items ?? []);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch audit logs.'));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, entityFilter, fromDate, toDate, page]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadLogs();
    });
    return () => {
      active = false;
    };
  }, [loadLogs]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const full = await rbacService.getAuditLogById(id);
      setDetailLog(full);
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Detail Load Failed', message: extractApiError(err) });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'sfbms-audit-logs.csv',
      ['Log ID', 'Timestamp', 'Actor', 'Action', 'Entity Type', 'Entity ID', 'IP Address'],
      logs.map((l) => [
        l.id,
        l.created_at ?? '',
        l.users?.username ?? 'system',
        l.action,
        l.entity_type,
        l.entity_id ?? '',
        l.ip_address ?? '',
      ])
    );
    setNotice({ tone: 'success', title: 'Exported CSV', message: `Exported ${formatCount(logs.length, 'audit log record')}.` });
  };

  const columns: DataTableColumn<ApiAuditLog>[] = [
    { key: 'id', header: 'Reference', render: (r) => <span className="font-mono-code text-xs font-semibold text-[#334155]">{formatReferenceId(r.id, 'LOG')}</span> },
    { key: 'timestamp', header: 'Timestamp', render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.created_at)}</span> },
    { key: 'actor', header: 'Actor', render: (r) => <span className="font-medium text-[#0F172A]">{r.users?.username ?? 'System'}</span> },
    { key: 'action', header: 'Action', render: (r) => <span className="text-xs font-medium text-[#0F172A]">{formatActionLabel(r.action)}</span> },
    { key: 'entity', header: 'Module', render: (r) => <span className="text-xs text-[#334155]">{formatEntityLabel(r.entity_type)}</span> },
    { key: 'ip', header: 'IP Address', render: (r) => <span className="font-mono-code text-xs">{r.ip_address || '—'}</span> },
    {
      key: 'result',
      header: 'Inspect',
      render: (r) => (
        <button type="button" onClick={() => void openDetail(r.id)} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
          {detailLoading ? '...' : 'Details'}
        </button>
      ),
    },
  ];

  return (
    <SuperAdminShell
      breadcrumb="Operations · Audit Logs"
      title="Operations — Immutable Audit Logs"
      subtitle="Search and review immutable audit records across all banking operations."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/system/login-activity')}>
            Login Activity
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadLogs()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="sm" leftIcon={<DownloadIcon size={15} />} disabled={logs.length === 0} onClick={handleExport}>
            Export CSV
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Audit Logs" message={error} /> : null}

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="audit-action-filter" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Action Contains</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="audit-action-filter"
                type="search"
                value={actionFilter}
                onChange={(e) => { setPage(1); setActionFilter(e.target.value); }}
                placeholder="Search by action (e.g. Login, Branch, Role)..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Module"
              value={entityFilter}
              onChange={(e) => { setPage(1); setEntityFilter(e.target.value); }}
              options={[
                { label: 'All Modules', value: '' },
                { label: 'Authentication Sessions', value: 'auth_sessions' },
                { label: 'Users', value: 'users' },
                { label: 'Roles', value: 'ROLE' },
                { label: 'Branches', value: 'branches' },
                { label: 'Banking Outlets', value: 'banking_outlets' },
                { label: 'Approval Requests', value: 'approval_requests' },
                { label: 'System Parameters', value: 'system_parameters' },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="audit-from-date" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">From Date</label>
            <input
              id="audit-from-date"
              type="date"
              value={fromDate}
              onChange={(e) => { setPage(1); setFromDate(e.target.value); }}
              className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="audit-to-date" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">To Date</label>
            <input
              id="audit-to-date"
              type="date"
              value={toDate}
              onChange={(e) => { setPage(1); setToDate(e.target.value); }}
              className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-1">
            <Button variant="outline" fullWidth onClick={() => { setPage(1); setActionFilter(''); setEntityFilter(''); setFromDate(''); setToDate(''); }}>
              Clear
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading audit logs...</div>
        ) : (
          <>
            <DataTable
              data={logs}
              columns={columns}
              rowKey={(r) => r.id}
              pageSize={20}
              totalLabel={`Page ${pagination.page} of ${Math.max(1, pagination.totalPages)} · ${formatCount(pagination.total, 'audit record')}`}
              emptyMessage="No audit records match your filters."
            />
            {pagination.totalPages > 1 ? (
              <div className="flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous Page
                </Button>
                <Badge tone="neutral">{page} / {pagination.totalPages}</Badge>
                <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next Page
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      <ConfirmModal
        open={Boolean(detailLog)}
        onClose={() => setDetailLog(null)}
        title={detailLog ? `Audit Entry · ${formatActionLabel(detailLog.action)}` : 'Audit Entry'}
        subtitle={detailLog ? `Reference: ${formatReferenceId(detailLog.id, 'LOG')}` : undefined}
        badgeLabel="Immutable"
        badgeTone="neutral"
        maxWidthClass="max-w-[640px]"
        footer={<Button variant="outline" size="sm" onClick={() => setDetailLog(null)}>Close</Button>}
      >
        {detailLog ? (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="text-[#64748B]">Audit Record ID</span><CopyableId value={detailLog.id} prefix="LOG" compact={false} /></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Actor</span><span className="font-medium text-[#0F172A]">{detailLog.users?.username ?? 'System'}{detailLog.users?.email ? ` (${detailLog.users.email})` : ''}</span></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Module</span><span className="font-medium text-[#0F172A]">{formatEntityLabel(detailLog.entity_type)}</span></div>
              {detailLog.entity_id ? (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="text-[#64748B]">Target Record ID</span><CopyableId value={detailLog.entity_id} compact={false} /></div>
              ) : null}
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">IP Address</span><span className="font-mono-code text-[#0F172A]">{detailLog.ip_address ?? '—'}</span></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Timestamp</span><span className="font-mono-code text-[#0F172A]">{formatDateTime(detailLog.created_at)}</span></div>
            </div>
            <div>
              <p className="mb-1.5 font-semibold text-[#0F172A]">Previous Values</p>
              <StructuredDetailsCard data={detailLog.old_values} emptyMessage="No previous values recorded." />
            </div>
            <div>
              <p className="mb-1.5 font-semibold text-[#0F172A]">New Values</p>
              <StructuredDetailsCard data={detailLog.new_values} emptyMessage="No new values recorded." />
            </div>
          </div>
        ) : null}
      </ConfirmModal>
    </SuperAdminShell>
  );
}

export default function SuperAdminAuditLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading audit logs...
        </div>
      }
    >
      <AuditLogsContent />
    </Suspense>
  );
}
