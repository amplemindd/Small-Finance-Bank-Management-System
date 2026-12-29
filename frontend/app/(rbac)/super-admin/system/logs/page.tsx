'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { DownloadIcon, SearchIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SelectField } from '@/components/ui/SelectField';
import { rbacService } from '@/services/rbacService';
import type { ApiAuditLog } from '@/types/superAdmin';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel } from '@/utils/superAdminHelpers';

export default function SuperAdminSystemLogsPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listAuditLogs({ page: 1, limit: 100 });
      setLogs(res.items ?? []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load system logs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadLogs();
    });
    return () => {
      active = false;
    };
  }, [loadLogs]);

  const entityTypes = useMemo(() => [...new Set(logs.map((l) => l.entity_type))].sort(), [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (entityFilter !== 'ALL' && log.entity_type !== entityFilter) return false;
      if (!q) return true;
      return (
        log.id.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.entity_type.toLowerCase().includes(q) ||
        (log.users?.username || '').toLowerCase().includes(q)
      );
    });
  }, [logs, query, entityFilter]);

  const exportLogs = () => {
    const text = filtered
      .map(
        (l) =>
          `[${l.created_at ?? ''}] [${l.entity_type}] ${l.action} actor=${l.users?.username ?? 'system'} entity=${l.entity_id ?? 'null'} ip=${l.ip_address ?? 'null'} id=${l.id}`
      )
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sfbms-audit-diagnostics.log';
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ tone: 'success', title: 'Downloaded', message: `Exported ${filtered.length} diagnostic audit lines.` });
  };

  const columns: DataTableColumn<ApiAuditLog>[] = [
    { key: 'ts', header: 'Timestamp', render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.created_at)}</span> },
    { key: 'entity', header: 'Module', render: (r) => <span className="text-xs font-medium text-[#0F172A]">{formatEntityLabel(r.entity_type)}</span> },
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <Badge tone={r.action.includes('FAIL') || r.action.includes('REJECT') ? 'danger' : r.action.includes('STATUS') || r.action.includes('UPDATE') ? 'warning' : 'primary'}>
          {formatActionLabel(r.action)}
        </Badge>
      ),
    },
    { key: 'actor', header: 'Actor', render: (r) => r.users?.username ?? 'System' },
    { key: 'corr', header: 'Event ID', render: (r) => <CopyableId value={r.id} prefix="EVT" /> },
  ];

  return (
    <SuperAdminShell
      breadcrumb="System · System Logs"
      title="System — Diagnostic Event Logs"
      subtitle="Browse and export structured system event records."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/dashboard')}>
            Overview
          </Button>
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void loadLogs()}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="sm" leftIcon={<DownloadIcon size={15} />} disabled={filtered.length === 0} onClick={exportLogs}>
            Download Logs
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Load Failed" message={error} /> : null}

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label htmlFor="sys-logs-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="sys-logs-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search event ID, action, user, or module..."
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
                { label: 'All Modules', value: 'ALL' },
                ...entityTypes.map((et) => ({ label: formatEntityLabel(et), value: et })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading event logs...</div>
        ) : (
          <DataTable data={filtered} columns={columns} rowKey={(r) => r.id} emptyMessage="No log entries found." />
        )}
      </section>
    </SuperAdminShell>
  );
}
