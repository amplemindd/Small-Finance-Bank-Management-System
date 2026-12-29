'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangleIcon, CheckCircleIcon } from '@/components/icons/BankingIcons';
import { ClockIcon, RadioIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { KpiCard } from '@/components/ui/KpiCard';
import { rbacService } from '@/services/rbacService';
import type { ApiBranch } from '@/types/superAdmin';
import { extractApiError, formatEnumLabel } from '@/utils/superAdminHelpers';

export default function SuperAdminOperationalMonitoringPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [healthText, setHealthText] = useState('CHECKING');
  const [healthMeta, setHealthMeta] = useState('Checking availability');
  const [rootMeta, setRootMeta] = useState('Checking');
  const [pendingTotal, setPendingTotal] = useState(0);
  const [auditTotal, setAuditTotal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadTelemetry = useCallback(async (showToast = false) => {
    setRefreshing(true);
    try {
      const [health, root, brList, pendingRes, auditRes] = await Promise.allSettled([
        rbacService.checkApiHealth(),
        rbacService.checkRootApi(),
        rbacService.listBranches(),
        rbacService.listApprovals({ status: 'PENDING', page: 1, limit: 1 }),
        rbacService.listAuditLogs({ page: 1, limit: 1 }),
      ]);

      if (health.status === 'fulfilled') {
        setHealthText(health.value.healthy ? 'HEALTHY' : 'OFFLINE');
        setHealthMeta(`${health.value.healthy ? 'OK' : 'ERR'} · ${health.value.latencyMs}ms`);
      }
      if (root.status === 'fulfilled') {
        setRootMeta(`${root.value.healthy ? 'OK' : 'ERR'} · ${root.value.latencyMs}ms`);
      }
      if (brList.status === 'fulfilled') setBranches(brList.value);
      if (pendingRes.status === 'fulfilled') setPendingTotal(pendingRes.value.pagination.total);
      if (auditRes.status === 'fulfilled') setAuditTotal(auditRes.value.pagination.total);

      if (showToast) {
        const failed = [health, root, brList, pendingRes, auditRes].find((r) => r.status === 'rejected');
        if (failed && failed.status === 'rejected') {
          setNotice({ tone: 'warning', title: 'Partial Refresh', message: extractApiError(failed.reason) });
        } else {
          setNotice({ tone: 'success', title: 'Telemetry Refreshed', message: 'Operational status and queue counts updated.' });
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadTelemetry(false);
    });
    return () => {
      active = false;
    };
  }, [loadTelemetry]);

  const columns: DataTableColumn<ApiBranch>[] = [
    { key: 'branch', header: 'Branch', render: (r) => <span className="font-semibold text-[#0F172A]">{r.branch_code} · {r.branch_name}</span> },
    { key: 'city', header: 'Location', render: (r) => `${r.city}, ${r.state}` },
    { key: 'outlets', header: 'Outlets', render: (r) => r._count?.banking_outlets ?? 0 },
    { key: 'staff', header: 'Assigned Staff', render: (r) => r._count?.employees ?? 0 },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(r.status)}</Badge>,
    },
  ];

  const activeBranches = branches.filter((b) => b.status === 'ACTIVE').length;

  return (
    <SuperAdminShell
      breadcrumb="Operations · Operational Monitoring"
      title="Operations — Operational Monitoring"
      subtitle="Monitor branch readiness, operational status, and pending approval queues."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/operations/audit-logs')}>
            Audit Logs
          </Button>
          <Button variant="primary" size="sm" disabled={refreshing} onClick={() => void loadTelemetry(true)}>
            {refreshing ? 'Refreshing...' : 'Refresh Telemetry'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Branches" value={`${activeBranches} / ${branches.length}`} meta="Operational network" tone="success" icon={<RadioIcon size={17} />} />
        <KpiCard label="Pending Approvals" value={String(pendingTotal)} meta="Maker-Checker Queue" tone={pendingTotal > 0 ? 'warning' : 'success'} icon={<ClockIcon size={17} />} />
        <KpiCard label="Audit Log Entries" value={String(auditTotal)} meta={`Service: ${rootMeta}`} tone="primary" icon={<AlertTriangleIcon size={17} />} />
        <KpiCard label="System Status" value={formatEnumLabel(healthText)} meta={healthMeta} tone={healthText === 'HEALTHY' ? 'success' : 'warning'} icon={<CheckCircleIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-[15px] font-semibold text-[#0F172A]">Branch Operational Status</h2>
        <DataTable data={branches} columns={columns} rowKey={(r) => r.id} emptyMessage="No branches available." />
      </section>
    </SuperAdminShell>
  );
}
