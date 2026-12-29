'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangleIcon, CheckCircleIcon } from '@/components/icons/BankingIcons';
import { ActivityIcon, DownloadIcon, SearchIcon, XCircleIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { KpiCard } from '@/components/ui/KpiCard';
import { SelectField } from '@/components/ui/SelectField';
import { rbacService } from '@/services/rbacService';
import type { ApiAuditLog } from '@/types/superAdmin';
import { exportToCsv, extractApiError, formatActionLabel, formatDateTime, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminLoginActivityPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadLoginLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [loginRes, logoutRes, pwRes] = await Promise.all([
        rbacService.listAuditLogs({ action: 'LOGIN', page: 1, limit: 50 }),
        rbacService.listAuditLogs({ action: 'LOGOUT', page: 1, limit: 50 }),
        rbacService.listAuditLogs({ action: 'PASSWORD', page: 1, limit: 50 }),
      ]);
      const combined = [
        ...(loginRes.items ?? []),
        ...(logoutRes.items ?? []),
        ...(pwRes.items ?? []),
      ];
      const unique = new Map<string, ApiAuditLog>();
      combined.forEach((item) => unique.set(item.id, item));
      const sorted = [...unique.values()].sort(
        (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
      );
      setLogs(sorted);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch authentication audit logs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadLoginLogs();
    });
    return () => {
      active = false;
    };
  }, [loadLoginLogs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((r) => {
      if (actionFilter !== 'ALL' && !r.action.includes(actionFilter)) return false;
      if (!q) return true;
      return (
        r.action.toLowerCase().includes(q) ||
        (r.users?.username || '').toLowerCase().includes(q) ||
        (r.users?.email || '').toLowerCase().includes(q) ||
        (r.ip_address || '').includes(q)
      );
    });
  }, [logs, query, actionFilter]);

  const handleExport = () => {
    exportToCsv(
      'sfbms-login-activity.csv',
      ['Log ID', 'User', 'Email', 'Action', 'IP Address', 'Timestamp'],
      filtered.map((r) => [
        r.id,
        r.users?.username ?? 'unknown',
        r.users?.email ?? '',
        r.action,
        r.ip_address ?? '',
        r.created_at ?? '',
      ])
    );
    setNotice({ tone: 'success', title: 'CSV Exported', message: `Downloaded ${filtered.length} authentication events.` });
  };

  const columns: DataTableColumn<ApiAuditLog>[] = [
    { key: 'id', header: 'Reference', render: (r) => <span className="font-mono-code text-xs text-[#334155]">{formatReferenceId(r.id, 'EVT')}</span> },
    { key: 'user', header: 'User', render: (r) => <span className="font-medium text-[#0F172A]">{r.users?.username ?? 'Unknown'}</span> },
    { key: 'email', header: 'Email', render: (r) => r.users?.email ?? '—' },
    { key: 'action', header: 'Event Action', render: (r) => <Badge tone={r.action.includes('FAIL') ? 'danger' : r.action.includes('LOGOUT') ? 'neutral' : 'success'}>{formatActionLabel(r.action)}</Badge> },
    { key: 'ip', header: 'IP Address', render: (r) => <span className="font-mono-code text-xs">{r.ip_address || '—'}</span> },
    { key: 'time', header: 'Timestamp', render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.created_at)}</span> },
  ];

  const loginSuccess = logs.filter((l) => l.action === 'LOGIN_SUCCESS').length;
  const logoutCount = logs.filter((l) => l.action.includes('LOGOUT')).length;
  const pwCount = logs.filter((l) => l.action.includes('PASSWORD')).length;

  return (
    <SuperAdminShell
      breadcrumb="System · Login Activity"
      title="System — Authentication & Login Activity"
      subtitle="Review sign-in, sign-out, and password change events across user accounts."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/system/logs')}>
            System Logs
          </Button>
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void loadLoginLogs()}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="sm" leftIcon={<DownloadIcon size={15} />} disabled={filtered.length === 0} onClick={handleExport}>
            Export CSV
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Load Failed" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Auth Events" value={String(logs.length)} meta="Sign-in, sign-out & password" tone="primary" icon={<ActivityIcon size={17} />} />
        <KpiCard label="Login Success" value={String(loginSuccess)} meta="Successful sign-ins" tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Logout Events" value={String(logoutCount)} meta="Sign-out events" tone="warning" icon={<XCircleIcon size={17} />} />
        <KpiCard label="Password Events" value={String(pwCount)} meta="Changed / Reset" tone="primary" icon={<AlertTriangleIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label htmlFor="login-activity-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="login-activity-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search user, email, IP address, action..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <SelectField
              label="Event Type"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              options={[
                { label: 'All Auth Events', value: 'ALL' },
                { label: 'Login', value: 'LOGIN' },
                { label: 'Logout', value: 'LOGOUT' },
                { label: 'Password', value: 'PASSWORD' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading login activity...</div>
        ) : (
          <DataTable data={filtered} columns={columns} rowKey={(r) => r.id} emptyMessage="No login activity records found." />
        )}
      </section>
    </SuperAdminShell>
  );
}
