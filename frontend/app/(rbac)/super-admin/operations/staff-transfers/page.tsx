'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircleIcon } from '@/components/icons/BankingIcons';
import { ArrowLeftRightIcon, ClockIcon, PlusIcon, XCircleIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { InputField } from '@/components/ui/InputField';
import { KpiCard } from '@/components/ui/KpiCard';
import { SelectField } from '@/components/ui/SelectField';
import { rbacService } from '@/services/rbacService';
import type { ApiApprovalRequest, ApiBranch, ApiEmployee } from '@/types/superAdmin';
import { extractApiError, formatDateTime, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminStaffTransfersPage() {
  const router = useRouter();
  const [transfers, setTransfers] = useState<ApiApprovalRequest[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [tEmpId, setTEmpId] = useState('');
  const [tToBranchId, setTToBranchId] = useState('');
  const [tEffective, setTEffective] = useState(new Date().toISOString().slice(0, 10));

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [apprRes, empRes, brList] = await Promise.all([
        rbacService.listApprovals({ entity_type: 'employees', page: 1, limit: 100 }),
        rbacService.listEmployees({ page: 1, limit: 100 }),
        rbacService.listBranches(),
      ]);
      setTransfers(apprRes.items ?? []);
      setEmployees(empRes.items ?? []);
      setBranches(brList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff transfer requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleDecision = async (req: ApiApprovalRequest, decision: 'APPROVED' | 'REJECTED') => {
    try {
      if (decision === 'APPROVED') {
        await rbacService.approveRequest(req.id, 'Approved staff transfer request.');
      } else {
        await rbacService.rejectRequest(req.id, 'Rejected due to staffing constraints.');
      }
      setNotice({ tone: 'success', title: `Transfer ${formatEnumLabel(decision)}`, message: `Request ${formatReferenceId(req.id, 'TRF')} marked ${formatEnumLabel(decision)}.` });
      await loadData();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Decision Failed', message: extractApiError(err) });
    }
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const emp = employees.find((x) => x.id === tEmpId);
    const toBr = branches.find((b) => b.id === tToBranchId);
    if (!emp || !toBr) {
      setFormError('Select an employee and target branch.');
      return;
    }
    setSaving(true);
    try {
      await rbacService.createApproval({
        entity_type: 'employees',
        entity_id: emp.id,
        action: 'TRANSFER_BRANCH',
        request_data: {
          employee_code: emp.employee_code,
          employee_name: `${emp.first_name} ${emp.last_name}`,
          from_branch: emp.branches?.branch_code ?? emp.branch_id,
          to_branch: toBr.branch_code,
          to_branch_id: toBr.id,
          effective_date: tEffective,
        },
      });
      setCreateOpen(false);
      setNotice({ tone: 'success', title: 'Transfer Request Submitted', message: `Submitted transfer request for ${emp.first_name} ${emp.last_name}.` });
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ApiApprovalRequest>[] = [
    { key: 'id', header: 'Reference', render: (r) => <span className="font-mono-code text-xs font-semibold text-[#334155]">{formatReferenceId(r.id, 'TRF')}</span> },
    {
      key: 'employee',
      header: 'Employee',
      render: (r) => {
        if (r.request_data?.employee_name) return String(r.request_data.employee_name);
        const match = employees.find((e) => e.id === r.entity_id);
        return match ? `${match.first_name} ${match.last_name}` : formatReferenceId(r.entity_id, 'EMP');
      },
    },
    {
      key: 'from',
      header: 'From Branch',
      render: (r) => {
        const val = r.request_data?.from_branch;
        return val ? formatReferenceId(String(val), 'BRN') : '—';
      },
    },
    {
      key: 'to',
      header: 'To Branch',
      render: (r) => {
        const val = r.request_data?.to_branch;
        return val ? formatReferenceId(String(val), 'BRN') : '—';
      },
    },
    { key: 'effective', header: 'Effective / Requested', render: (r) => String(r.request_data?.effective_date ?? formatDateTime(r.requested_at)) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'APPROVED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'danger'}>{formatEnumLabel(r.status)}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'PENDING' ? (
          <div className="flex gap-3 text-xs font-semibold">
            <button type="button" onClick={() => void handleDecision(r, 'APPROVED')} className="text-[#047857] hover:underline cursor-pointer">
              Approve
            </button>
            <button type="button" onClick={() => void handleDecision(r, 'REJECTED')} className="text-[#B91C1C] hover:underline cursor-pointer">
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-[#64748B]">Decided</span>
        ),
    },
  ];

  const pendingCount = transfers.filter((t) => t.status === 'PENDING').length;
  const approvedCount = transfers.filter((t) => t.status === 'APPROVED').length;
  const rejectedCount = transfers.filter((t) => t.status === 'REJECTED').length;

  return (
    <SuperAdminShell
      breadcrumb="Operations · Staff Transfer Requests"
      title="Operations — Staff Transfer Requests"
      subtitle="Submit and review employee branch transfer requests."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/employees')}>
            Employees
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusIcon size={15} />}
            onClick={() => {
              setFormError(null);
              setTEmpId(employees[0]?.id ?? '');
              setTToBranchId(branches[0]?.id ?? '');
              setCreateOpen(true);
            }}
          >
            Request Transfer
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Transfers" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Pending Transfers" value={String(pendingCount)} meta="Maker-Checker Queue" tone="warning" icon={<ArrowLeftRightIcon size={17} />} />
        <KpiCard label="Approved" value={String(approvedCount)} meta="Completed transfers" tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Rejected" value={String(rejectedCount)} meta="Returned" tone="danger" icon={<XCircleIcon size={17} />} />
        <KpiCard label="Total Requests" value={String(transfers.length)} meta="All transfer requests" tone="primary" icon={<ClockIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading transfer requests...</div>
        ) : (
          <DataTable
            data={transfers}
            columns={columns}
            rowKey={(r) => r.id}
            emptyMessage="No staff transfer requests found."
          />
        )}
      </section>

      <ConfirmModal
        open={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        title="Submit Staff Transfer Request"
        subtitle="Submit a branch transfer request for Maker-Checker approval."
        badgeLabel="New Transfer"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="transfer-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Transfer Request'}
            </Button>
          </>
        }
      >
        <form id="transfer-form" onSubmit={handleCreateTransfer} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Transfer Error" message={formError} /> : null}
          <SelectField
            label="Employee"
            value={tEmpId}
            onChange={(e) => setTEmpId(e.target.value)}
            options={employees.map((emp) => ({
              label: `${emp.employee_code || formatReferenceId(emp.id, 'EMP')} · ${emp.first_name} ${emp.last_name}`,
              value: emp.id,
            }))}
          />
          <SelectField
            label="Target Branch"
            value={tToBranchId}
            onChange={(e) => setTToBranchId(e.target.value)}
            options={branches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id }))}
          />
          <InputField label="Effective Date" type="date" value={tEffective} onChange={(e) => setTEffective(e.target.value)} />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
