'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRightIcon, BuildingIcon } from '@/components/icons/BankingIcons';
import {
  ClipboardCheckIcon,
  MapPinIcon,
  PlusIcon,
  ShieldIcon,
  UserCheckIcon,
  UsersIcon,
} from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { InputField } from '@/components/ui/InputField';
import { KpiCard } from '@/components/ui/KpiCard';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type {
  ApiApprovalRequest,
  ApiAuditLog,
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  ApiOutlet,
  ApiUser,
} from '@/types/superAdmin';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel, formatEnumLabel } from '@/utils/superAdminHelpers';

interface DashboardData {
  branches: ApiBranch[];
  outlets: ApiOutlet[];
  employees: ApiEmployee[];
  employeesTotal: number;
  users: ApiUser[];
  departments: ApiDepartment[];
  pendingApprovals: ApiApprovalRequest[];
  pendingTotal: number;
  recentAudits: ApiAuditLog[];
  loginAudits: ApiAuditLog[];
  partialErrors: string[];
}

export default function SuperAdminDashboardOverviewPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManageBranches = hasPermission('BRANCH_MANAGE');

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bCode, setBCode] = useState('');
  const [bName, setBName] = useState('');
  const [bIfsc, setBIfsc] = useState('');
  const [bAddress, setBAddress] = useState('');
  const [bCity, setBCity] = useState('');
  const [bState, setBState] = useState('');
  const [bPincode, setBPincode] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bEmail, setBEmail] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        rbacService.listBranches(),
        rbacService.listOutlets(),
        rbacService.listEmployees({ page: 1, limit: 100 }),
        rbacService.listUsers(),
        rbacService.listDepartments(),
        rbacService.listApprovals({ status: 'PENDING', page: 1, limit: 5 }),
        rbacService.listAuditLogs({ page: 1, limit: 5 }),
        rbacService.listAuditLogs({ action: 'LOGIN', page: 1, limit: 5 }),
      ]);

      const partialErrors: string[] = [];
      const labels = [
        'Branches',
        'Outlets',
        'Employees',
        'Users',
        'Departments',
        'Pending Approvals',
        'Audit Logs',
        'Login Logs',
      ];
      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          partialErrors.push(`${labels[idx]}: ${extractApiError(res.reason)}`);
        }
      });

      const allFailed = results.every((r) => r.status === 'rejected');
      if (allFailed) {
        setError(partialErrors[0] || 'Unable to load dashboard data. Please try again.');
        return;
      }

      const branches = results[0].status === 'fulfilled' ? results[0].value : [];
      const outlets = results[1].status === 'fulfilled' ? results[1].value : [];
      const empRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const users = results[3].status === 'fulfilled' ? results[3].value : [];
      const departments = results[4].status === 'fulfilled' ? results[4].value : [];
      const pendingRes = results[5].status === 'fulfilled' ? results[5].value : null;
      const auditRes = results[6].status === 'fulfilled' ? results[6].value : null;
      const loginRes = results[7].status === 'fulfilled' ? results[7].value : null;

      setData({
        branches,
        outlets,
        employees: empRes?.items ?? [],
        employeesTotal: empRes?.pagination?.total ?? 0,
        users,
        departments,
        pendingApprovals: pendingRes?.items ?? [],
        pendingTotal: pendingRes?.pagination?.total ?? 0,
        recentAudits: auditRes?.items ?? [],
        loginAudits: loginRes?.items ?? [],
        partialErrors,
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadDashboard();
    });
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (bCode.trim().length < 2 || bName.trim().length < 2 || bAddress.trim().length < 5) {
      setFormError('Branch code, name (min 2 chars), and address (min 5 chars) are required.');
      return;
    }
    if (!/^\d{6}$/.test(bPincode.trim())) {
      setFormError('Pincode must be exactly 6 digits.');
      return;
    }
    if (bIfsc.trim() && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bIfsc.trim().toUpperCase())) {
      setFormError('IFSC must match format like BANK0000001.');
      return;
    }

    setSaving(true);
    try {
      const created = await rbacService.createBranch({
        branch_code: bCode.trim().toUpperCase(),
        branch_name: bName.trim(),
        ifsc: bIfsc.trim() ? bIfsc.trim().toUpperCase() : null,
        address: bAddress.trim(),
        city: bCity.trim(),
        state: bState.trim(),
        pincode: bPincode.trim(),
        phone: bPhone.trim() || null,
        email: bEmail.trim() || null,
      });
      setAddOpen(false);
      setBCode('');
      setBName('');
      setBIfsc('');
      setBAddress('');
      setBCity('');
      setBState('');
      setBPincode('');
      setBPhone('');
      setBEmail('');
      setNotice({
        tone: 'success',
        title: 'Branch Created',
        message: `${created.branch_code} (${created.branch_name}) was created successfully.`,
      });
      await loadDashboard();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to create branch.'));
    } finally {
      setSaving(false);
    }
  };

  const activeBranches = data?.branches.filter((b) => b.status === 'ACTIVE').length ?? 0;
  const activeOutlets = data?.outlets.filter((o) => o.status === 'ACTIVE').length ?? 0;
  const activeUsers = data?.users.filter((u) => u.status === 'ACTIVE').length ?? 0;
  const activeEmployees = data?.employees.filter((e) => e.status === 'ACTIVE').length ?? 0;

  const deptDistribution = (data?.departments ?? []).map((dept) => {
    const count = (data?.employees ?? []).filter((e) => e.department_id === dept.id).length;
    const total = data?.employees.length || 1;
    return {
      id: dept.id,
      name: dept.department_name,
      count,
      percent: data?.employees.length ? Math.round((count / total) * 100) : 0,
    };
  });

  return (
    <SuperAdminShell
      breadcrumb="Dashboard · Overview"
      title="Super Admin Dashboard"
      subtitle="Overview of branch network status, workforce distribution, approval queues, and audit activity."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadDashboard()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/super-admin/dashboard/statistics')}
          >
            Banking Statistics
          </Button>
          {canManageBranches ? (
            <Button
              variant="primary"
              size="sm"
              rightIcon={<PlusIcon size={15} />}
              onClick={() => {
                setFormError(null);
                setAddOpen(true);
              }}
            >
              Add New Branch
            </Button>
          ) : null}
        </>
      }
    >
      {error ? (
        <AlertBanner tone="danger" title="Unable to Load Dashboard" message={error} />
      ) : null}

      {data?.partialErrors.length ? (
        <AlertBanner
          tone="warning"
          title="Some Modules Could Not Load"
          message={data.partialErrors.join(' | ')}
        />
      ) : null}

      {loading && !data ? (
        <div className="shadow-card flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-12 text-sm text-[#475569]">
          Loading dashboard metrics...
        </div>
      ) : data ? (
        <>
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              label="Total Branches"
              value={String(data.branches.length)}
              meta={`${activeBranches} Active`}
              tone="success"
              icon={<BuildingIcon size={17} />}
            />
            <KpiCard
              label="Banking Outlets"
              value={String(data.outlets.length)}
              meta={`${activeOutlets} Active`}
              tone="primary"
              icon={<MapPinIcon size={17} />}
            />
            <KpiCard
              label="Total Employees"
              value={String(data.employeesTotal)}
              meta={`${activeEmployees} Active (loaded)`}
              tone="success"
              icon={<UsersIcon size={17} />}
            />
            <KpiCard
              label="System Users"
              value={String(data.users.length)}
              meta={`${data.departments.length} Departments`}
              tone="primary"
              icon={<ShieldIcon size={17} />}
            />
            <KpiCard
              label="Active Users"
              value={String(activeUsers)}
              meta={
                data.users.length
                  ? `${Math.round((activeUsers / data.users.length) * 100)}% Active`
                  : 'No users'
              }
              tone="success"
              icon={<UserCheckIcon size={17} />}
            />
            <KpiCard
              label="Pending Approvals"
              value={String(data.pendingTotal)}
              meta="Maker-Checker Queue"
              tone={data.pendingTotal > 0 ? 'warning' : 'success'}
              icon={<ClipboardCheckIcon size={17} />}
            />
          </div>

          {/* Main Split: Branch-wise Overview + Department Distribution */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F172A]">Branch-wise Overview</h2>
                  <p className="text-xs text-[#64748B]">Active and inactive bank branches</p>
                </div>
                <Link
                  href="/super-admin/branches"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <span>View All Branches</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                      <th className="px-4 py-2.5">Code</th>
                      <th className="px-4 py-2.5">Branch Name</th>
                      <th className="px-4 py-2.5">City</th>
                      <th className="px-4 py-2.5">Outlets</th>
                      <th className="px-4 py-2.5">Staff</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                    {data.branches.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#64748B]">
                          No branches found. Create your first branch to get started.
                        </td>
                      </tr>
                    ) : (
                      data.branches.slice(0, 6).map((br) => (
                        <tr key={br.id} className="hover:bg-[#F8FAFC]">
                          <td className="font-mono-code px-4 py-3 font-medium text-[#0F172A]">
                            {br.branch_code}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#0F172A]">{br.branch_name}</td>
                          <td className="px-4 py-3 text-[#475569]">{br.city}</td>
                          <td className="px-4 py-3 text-[#475569]">
                            {br._count?.banking_outlets ?? 0}
                          </td>
                          <td className="px-4 py-3 text-[#475569]">{br._count?.employees ?? 0}</td>
                          <td className="px-4 py-3">
                            <Badge tone={br.status === 'ACTIVE' ? 'success' : 'danger'}>
                              {formatEnumLabel(br.status)}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Employee Distribution</h2>
                <Link
                  href="/super-admin/employees"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <span>View Staff</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </div>

              {deptDistribution.length === 0 ? (
                <p className="text-xs text-[#64748B]">No departments created yet.</p>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {deptDistribution.slice(0, 6).map((dept) => (
                    <div key={dept.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[#334155]">{dept.name}</span>
                        <span className="shrink-0 font-semibold text-[#0F172A]">
                          {dept.count} ({dept.percent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${Math.min(100, dept.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Bottom 3 Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">
                  Pending Approvals ({data.pendingTotal})
                </h2>
                <Link
                  href="/super-admin/operations/pending-approvals"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Review Queue
                </Link>
              </div>
              {data.pendingApprovals.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">No pending approval requests.</p>
              ) : (
                <div className="flex flex-col divide-y divide-[#F1F5F9]">
                  {data.pendingApprovals.slice(0, 4).map((req) => (
                    <div key={req.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F172A]">
                          {formatActionLabel(req.action)} · {formatEntityLabel(req.entity_type)}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">
                          Requested by {req.users_approval_requests_requested_byTousers?.username ?? 'User'} ·{' '}
                          {formatDateTime(req.requested_at)}
                        </p>
                      </div>
                      <Badge tone="warning">Pending</Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Recent Activities</h2>
                <Link
                  href="/super-admin/operations/audit-logs"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Audit Logs
                </Link>
              </div>
              {data.recentAudits.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">No audit entries recorded yet.</p>
              ) : (
                <div className="flex flex-col divide-y divide-[#F1F5F9]">
                  {data.recentAudits.slice(0, 4).map((log) => (
                    <div key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F172A]">
                          {formatActionLabel(log.action)}
                        </p>
                        <p className="truncate text-xs text-[#64748B]">
                          {log.users?.username ?? 'System'} · {formatEntityLabel(log.entity_type)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#64748B]">
                        {formatDateTime(log.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Login Activity</h2>
                <Link
                  href="/super-admin/system/login-activity"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  View Logins
                </Link>
              </div>
              {data.loginAudits.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">No login events found.</p>
              ) : (
                <div className="flex flex-col divide-y divide-[#F1F5F9]">
                  {data.loginAudits.slice(0, 4).map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F172A]">
                          {entry.users?.username ?? 'User'}
                        </p>
                        <p className="font-mono-code truncate text-[11px] text-[#64748B]">
                          {entry.ip_address ?? '—'} · {formatDateTime(entry.created_at)}
                        </p>
                      </div>
                      <Badge tone={entry.action.includes('FAIL') ? 'danger' : 'success'}>
                        {entry.action.includes('FAIL') ? 'Failed' : 'Success'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}

      {/* Add Branch Modal */}
      <ConfirmModal
        open={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        title="Add New Bank Branch"
        subtitle="Register a new bank branch with IFSC and contact details."
        badgeLabel="New Branch"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-branch-overview-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Creating...' : 'Create Branch'}
            </Button>
          </>
        }
      >
        <form id="add-branch-overview-form" onSubmit={handleAddBranch} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Validation Error" message={formError} /> : null}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Branch Code" placeholder="e.g. BR007" value={bCode} onChange={(e) => setBCode(e.target.value)} />
            <InputField label="IFSC Code (Optional)" placeholder="e.g. BANK0000007" value={bIfsc} onChange={(e) => setBIfsc(e.target.value)} />
          </div>
          <InputField label="Branch Name" placeholder="e.g. Nagpur East Branch" value={bName} onChange={(e) => setBName(e.target.value)} />
          <InputField label="Address" placeholder="Full branch street address" value={bAddress} onChange={(e) => setBAddress(e.target.value)} />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <InputField label="City" placeholder="Nagpur" value={bCity} onChange={(e) => setBCity(e.target.value)} />
            <InputField label="State" placeholder="Maharashtra" value={bState} onChange={(e) => setBState(e.target.value)} />
            <InputField label="Pincode" placeholder="440001" value={bPincode} onChange={(e) => setBPincode(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Phone (Optional)" placeholder="07122554400" value={bPhone} onChange={(e) => setBPhone(e.target.value)} />
            <InputField label="Email (Optional)" type="email" placeholder="branch@sfbms.in" value={bEmail} onChange={(e) => setBEmail(e.target.value)} />
          </div>
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
