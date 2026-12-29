'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BuildingIcon, CheckCircleIcon } from '@/components/icons/BankingIcons';
import {
  ActivityIcon,
  ClockIcon,
  DownloadIcon,
  MapPinIcon,
} from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { KpiCard } from '@/components/ui/KpiCard';
import { rbacService } from '@/services/rbacService';
import type { ApiApprovalRequest, ApiBranch, ApiDepartment, ApiOutlet, ApiUser } from '@/types/superAdmin';
import { exportToCsv, extractApiError, formatEnumLabel } from '@/utils/superAdminHelpers';

interface StateSummaryRow {
  state: string;
  branches: number;
  activeBranches: number;
  outlets: number;
  staff: number;
  health: 'OPTIMAL' | 'PARTIAL';
}

export default function SuperAdminBankingStatisticsPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [outlets, setOutlets] = useState<ApiOutlet[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [approvals, setApprovals] = useState<ApiApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [br, out, dept, usr, appr] = await Promise.all([
        rbacService.listBranches(),
        rbacService.listOutlets(),
        rbacService.listDepartments(),
        rbacService.listUsers(),
        rbacService.listApprovals({ page: 1, limit: 100 }),
      ]);
      setBranches(br);
      setOutlets(out);
      setDepartments(dept);
      setUsers(usr);
      setApprovals(appr.items ?? []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load banking statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadStats();
    });
    return () => {
      active = false;
    };
  }, [loadStats]);

  const stateRows = useMemo<StateSummaryRow[]>(() => {
    const map = new Map<string, StateSummaryRow>();
    branches.forEach((b) => {
      const key = b.state || 'Unspecified';
      const existing = map.get(key) ?? {
        state: key,
        branches: 0,
        activeBranches: 0,
        outlets: 0,
        staff: 0,
        health: 'OPTIMAL' as const,
      };
      existing.branches += 1;
      if (b.status === 'ACTIVE') existing.activeBranches += 1;
      existing.outlets += b._count?.banking_outlets ?? 0;
      existing.staff += b._count?.employees ?? 0;
      existing.health = existing.activeBranches === existing.branches ? 'OPTIMAL' : 'PARTIAL';
      map.set(key, existing);
    });
    return [...map.values()].sort((a, b) => b.branches - a.branches);
  }, [branches]);

  const outletTypeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    outlets.forEach((o) => {
      counts.set(o.outlet_type, (counts.get(o.outlet_type) ?? 0) + 1);
    });
    return [...counts.entries()];
  }, [outlets]);

  const ruralRatio = useMemo(() => {
    if (outlets.length === 0) return '0%';
    const rural = outlets.filter((o) => (o.rural_class || '').toUpperCase().includes('RURAL')).length;
    return `${Math.round((rural / outlets.length) * 100)}%`;
  }, [outlets]);

  const approvalRate = useMemo(() => {
    const decided = approvals.filter((a) => a.status !== 'PENDING');
    if (decided.length === 0) return '—';
    const approved = decided.filter((a) => a.status === 'APPROVED').length;
    return `${Math.round((approved / decided.length) * 100)}%`;
  }, [approvals]);

  const activeBranchPct = branches.length
    ? `${Math.round((branches.filter((b) => b.status === 'ACTIVE').length / branches.length) * 100)}%`
    : '0%';

  const exportCsvFile = () => {
    exportToCsv(
      'sfbms-banking-statistics.csv',
      ['State', 'Branches', 'Active Branches', 'Outlets', 'Staff', 'Health'],
      stateRows.map((r) => [r.state, r.branches, r.activeBranches, r.outlets, r.staff, r.health])
    );
    setNotice({ tone: 'success', title: 'CSV Exported', message: 'Downloaded state-wise statistics.' });
  };

  const columns: DataTableColumn<StateSummaryRow>[] = [
    { key: 'state', header: 'State / Region', render: (r) => <span className="font-semibold text-[#0F172A]">{r.state}</span> },
    { key: 'branches', header: 'Branches', render: (r) => r.branches },
    { key: 'activeBranches', header: 'Active', render: (r) => r.activeBranches },
    { key: 'outlets', header: 'Outlets', render: (r) => r.outlets },
    { key: 'staff', header: 'Employees', render: (r) => r.staff },
    {
      key: 'health',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.health === 'OPTIMAL' ? 'success' : 'warning'}>{formatEnumLabel(r.health)}</Badge>
      ),
    },
  ];

  return (
    <SuperAdminShell
      breadcrumb="Dashboard · Banking Statistics"
      title="Banking Statistics & Network Metrics"
      subtitle="Aggregated branch coverage, outlet classifications, department footprint, and approval metrics."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/dashboard/activity')}>
            System Activity
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadStats()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<DownloadIcon size={15} />}
            disabled={stateRows.length === 0}
            onClick={exportCsvFile}
          >
            Export Statistics CSV
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Statistics Load Failed" message={error} /> : null}

      {loading ? (
        <div className="shadow-card rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
          Computing network statistics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Active Branches" value={activeBranchPct} meta={`${branches.length} Total Branches`} tone="success" icon={<ActivityIcon size={17} />} />
            <KpiCard label="Rural Outlet Ratio" value={ruralRatio} meta={`${outlets.length} Total Outlets`} tone="primary" icon={<MapPinIcon size={17} />} />
            <KpiCard label="Approval Rate" value={approvalRate} meta={`${approvals.length} Requests Loaded`} tone="success" icon={<ClockIcon size={17} />} />
            <KpiCard label="Active System Users" value={String(users.filter((u) => u.status === 'ACTIVE').length)} meta={`${departments.length} Departments`} tone="primary" icon={<CheckCircleIcon size={17} />} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-7">
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Branch & Outlet Count by State</h2>
              {stateRows.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">No branch data available.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                  {stateRows.slice(0, 6).map((row) => {
                    const maxVal = Math.max(1, ...stateRows.map((s) => Math.max(s.branches, s.outlets)));
                    return (
                      <div key={row.state} className="flex flex-col items-center gap-2">
                        <span className="font-mono-code text-[11px] font-semibold text-[#0F172A]">
                          {row.branches} / {row.outlets}
                        </span>
                        <div className="flex h-32 w-full items-end justify-center gap-2 rounded-lg bg-[#F8FAFC] p-2">
                          <div className="w-4 rounded-t bg-[#0B1F3A]" style={{ height: `${Math.max(8, Math.round((row.branches / maxVal) * 100))}%` }} title={`${row.branches} Branches`} />
                          <div className="w-4 rounded-t bg-[#2563EB]" style={{ height: `${Math.max(8, Math.round((row.outlets / maxVal) * 100))}%` }} title={`${row.outlets} Outlets`} />
                        </div>
                        <span className="truncate text-xs font-medium text-[#64748B]">{row.state}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-5">
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Outlet Classification Mix</h2>
              {outletTypeCounts.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">No banking outlets registered yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {outletTypeCounts.map(([type, count]) => (
                    <div key={type} className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#64748B]">{formatEnumLabel(type)}</span>
                        <BuildingIcon size={15} className="text-[#2563EB]" />
                      </div>
                      <span className="text-sm font-bold text-[#0F172A]">
                        {count} {count === 1 ? 'Outlet' : 'Outlets'} ({Math.round((count / outlets.length) * 100)}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Regional / State Breakdown</h2>
              <p className="text-xs text-[#64748B]">Summary of branches, outlets, and assigned employees by state.</p>
            </div>
            <DataTable
              data={stateRows}
              columns={columns}
              rowKey={(r) => r.state}
              emptyMessage="No regional branch data found."
            />
          </section>
        </>
      )}
    </SuperAdminShell>
  );
}
