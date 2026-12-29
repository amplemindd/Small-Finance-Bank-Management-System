'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftIcon } from '@/components/icons/BankingIcons';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { InputField } from '@/components/ui/InputField';
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type {
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  EmployeeStatusValue,
} from '@/types/superAdmin';
import { extractApiError, formatDateOnly, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

function EmployeeDetailsEditor({
  employee,
  allEmployees,
  branches,
  departments,
  onRefresh,
}: {
  employee: ApiEmployee;
  allEmployees: ApiEmployee[];
  branches: ApiBranch[];
  departments: ApiDepartment[];
  onRefresh: () => Promise<void>;
}) {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('EMPLOYEE_MANAGE');

  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fFirst, setFFirst] = useState(employee.first_name);
  const [fLast, setFLast] = useState(employee.last_name);
  const [fDesig, setFDesig] = useState(employee.designation);
  const [fBranchId, setFBranchId] = useState(employee.branch_id);
  const [fDeptId, setFDeptId] = useState(employee.department_id);
  const [fManagerId, setFManagerId] = useState(employee.reporting_manager_id ?? '');

  const [statusValue, setStatusValue] = useState<EmployeeStatusValue>(
    (employee.status as EmployeeStatusValue) || 'ACTIVE'
  );
  const [statusSaving, setStatusSaving] = useState(false);

  const [extraBranchId, setExtraBranchId] = useState(branches[0]?.id ?? '');
  const [branchSaving, setBranchSaving] = useState(false);

  const initials = `${employee.first_name[0] ?? 'E'}${employee.last_name[0] ?? ''}`.toUpperCase();

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!fFirst.trim() || !fLast.trim() || fDesig.trim().length < 2) {
      setFormError('First name, last name, and designation are required.');
      return;
    }

    setSaving(true);
    try {
      await rbacService.updateEmployee(employee.id, {
        first_name: fFirst.trim(),
        last_name: fLast.trim(),
        designation: fDesig.trim(),
        branch_id: fBranchId,
        department_id: fDeptId,
        reporting_manager_id: fManagerId || null,
      });
      setEditOpen(false);
      setNotice({ tone: 'success', title: 'Employee Updated', message: 'Employment record saved successfully.' });
      await onRefresh();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to update employee.'));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async () => {
    setStatusSaving(true);
    try {
      await rbacService.updateEmployeeStatus(employee.id, statusValue);
      setNotice({
        tone: 'success',
        title: 'Status Updated',
        message: `${employee.employee_code || employee.first_name} status updated to ${formatEnumLabel(statusValue)}.${
          statusValue === 'INACTIVE' || statusValue === 'TERMINATED'
            ? ' Linked user login was deactivated and active sessions revoked.'
            : ''
        }`,
      });
      await onRefresh();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Status Update Failed', message: extractApiError(err) });
    } finally {
      setStatusSaving(false);
    }
  };

  const handleAssignBranch = async () => {
    if (!extraBranchId) return;
    setBranchSaving(true);
    try {
      await rbacService.assignEmployeeBranchAccess(employee.id, extraBranchId);
      const targetBr = branches.find((b) => b.id === extraBranchId);
      setNotice({
        tone: 'success',
        title: 'Branch Access Assigned',
        message: `Assigned access to ${targetBr ? `${targetBr.branch_code} · ${targetBr.branch_name}` : extraBranchId}.`,
      });
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Branch Access Failed', message: extractApiError(err) });
    } finally {
      setBranchSaving(false);
    }
  };

  const currentManager = allEmployees.find((e) => e.id === employee.reporting_manager_id);

  return (
    <SuperAdminShell
      breadcrumb={`Employee Management · ${employee.employee_code || employee.id.slice(0, 8)}`}
      title={`Employee Profile — ${employee.first_name} ${employee.last_name}`}
      subtitle="View and update employment details, linked account, status, and branch access."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <div className="w-52">
            <SelectField
              aria-label="Switch employee"
              value={employee.id}
              onChange={(e) =>
                router.push(`/super-admin/employees/details?id=${encodeURIComponent(e.target.value)}`)
              }
              options={allEmployees.map((emp) => ({
                label: `${emp.employee_code || formatReferenceId(emp.id, 'EMP')} · ${emp.first_name} ${emp.last_name}`,
                value: emp.id,
              }))}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeftIcon size={15} />}
            onClick={() => router.push('/super-admin/employees')}
          >
            Back to Employees
          </Button>
          {canManage ? (
            <Button variant="primary" size="sm" onClick={() => { setFormError(null); setEditOpen(true); }}>
              Edit Employee
            </Button>
          ) : null}
        </>
      }
    >
      <section className="shadow-card flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
            {initials}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">{employee.first_name} {employee.last_name}</h2>
            <p className="text-xs text-[#64748B]">
              {employee.employee_code || '—'} · {employee.designation} · Joined {formatDateOnly(employee.joining_date)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={employee.status === 'ACTIVE' ? 'success' : employee.status === 'ON_LEAVE' ? 'warning' : 'danger'}>
            {formatEnumLabel(employee.status || 'ACTIVE')}
          </Badge>
          {employee.branches ? (
            <Badge tone="primary">{employee.branches.branch_code} · {employee.branches.branch_name}</Badge>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-6">
          <h3 className="text-[15px] font-semibold text-[#0F172A]">Employment Details</h3>
          <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1">
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <span className="font-medium text-[#64748B]">Employee ID</span>
              <CopyableId value={employee.id} prefix="EMP" compact={false} />
            </div>
            {[
              ['Employee Code', employee.employee_code || '—'],
              ['Department', employee.departments ? `${employee.departments.department_code || ''} ${employee.departments.department_name}`.trim() : '—'],
              ['Primary Branch', employee.branches ? `${employee.branches.branch_code} · ${employee.branches.branch_name} (${employee.branches.city})` : '—'],
              ['Reporting Manager', currentManager ? `${currentManager.employee_code || ''} ${currentManager.first_name} ${currentManager.last_name}`.trim() : 'None'],
              ['Joining Date', formatDateOnly(employee.joining_date)],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <span className="font-medium text-[#64748B]">{k}</span>
                <span className="font-mono-code break-all font-medium text-[#0F172A]">{v}</span>
              </div>
            ))}
          </div>

          {canManage ? (
            <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <SelectField
                    label="Update Employment Status"
                    value={statusValue}
                    onChange={(e) => setStatusValue(e.target.value as EmployeeStatusValue)}
                    options={[
                      { label: 'Active', value: 'ACTIVE' },
                      { label: 'On Leave', value: 'ON_LEAVE' },
                      { label: 'Inactive (revokes login)', value: 'INACTIVE' },
                      { label: 'Terminated (revokes login)', value: 'TERMINATED' },
                    ]}
                  />
                </div>
                <Button variant="danger-outline" size="sm" disabled={statusSaving} onClick={() => void handleUpdateStatus()}>
                  {statusSaving ? 'Updating...' : 'Apply Status'}
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#0F172A]">Linked System User</h3>
              {employee.users ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    router.push(`/super-admin/users/access?id=${encodeURIComponent(employee.users!.id)}`)
                  }
                >
                  Manage Access
                </Button>
              ) : null}
            </div>
            {employee.users ? (
              <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1 text-xs">
                <div className="flex justify-between gap-2 py-2.5">
                  <span className="text-[#64748B]">Username</span>
                  <span className="font-mono-code font-medium text-[#0F172A]">{employee.users.username}</span>
                </div>
                <div className="flex justify-between gap-2 py-2.5">
                  <span className="text-[#64748B]">Email</span>
                  <span className="font-mono-code text-[#0F172A]">{employee.users.email}</span>
                </div>
                <div className="flex justify-between gap-2 py-2.5">
                  <span className="text-[#64748B]">Phone</span>
                  <span className="font-mono-code text-[#0F172A]">{employee.users.phone || '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <span className="text-[#64748B]">User Status</span>
                  <Badge tone={employee.users.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(employee.users.status)}</Badge>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">No system user account linked.</p>
            )}
          </section>

          {canManage ? (
            <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="text-[15px] font-semibold text-[#0F172A]">Assign Additional Branch Access</h3>
              <p className="text-xs text-[#64748B]">
                Grant this employee access to an additional bank branch.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <SelectField
                    label="Branch"
                    value={extraBranchId}
                    onChange={(e) => setExtraBranchId(e.target.value)}
                    options={branches.map((b) => ({
                      label: `${b.branch_code} · ${b.branch_name}`,
                      value: b.id,
                    }))}
                  />
                </div>
                <Button variant="primary" size="sm" disabled={branchSaving || !extraBranchId} onClick={() => void handleAssignBranch()}>
                  {branchSaving ? 'Assigning...' : 'Assign Branch'}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <ConfirmModal
        open={editOpen}
        onClose={() => !saving && setEditOpen(false)}
        title={`Edit ${employee.employee_code || employee.first_name}`}
        subtitle="Update employee profile, branch, and department details."
        badgeLabel="Edit Profile"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" form="edit-emp-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form id="edit-emp-form" onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Update Error" message={formError} /> : null}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="First Name" value={fFirst} onChange={(e) => setFFirst(e.target.value)} />
            <InputField label="Last Name" value={fLast} onChange={(e) => setFLast(e.target.value)} />
          </div>
          <InputField label="Designation" value={fDesig} onChange={(e) => setFDesig(e.target.value)} />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <SelectField
              label="Primary Branch"
              value={fBranchId}
              onChange={(e) => setFBranchId(e.target.value)}
              options={branches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id }))}
            />
            <SelectField
              label="Department"
              value={fDeptId}
              onChange={(e) => setFDeptId(e.target.value)}
              options={departments.map((d) => ({ label: d.department_name, value: d.id }))}
            />
          </div>
          <SelectField
            label="Reporting Manager"
            value={fManagerId}
            onChange={(e) => setFManagerId(e.target.value)}
            options={[
              { label: 'None', value: '' },
              ...allEmployees
                .filter((e) => e.id !== employee.id)
                .map((emp) => ({
                  label: `${emp.employee_code || formatReferenceId(emp.id, 'EMP')} · ${emp.first_name} ${emp.last_name}`,
                  value: emp.id,
                })),
            ]}
          />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}

function EmployeeDetailsContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get('id');

  const [allEmployees, setAllEmployees] = useState<ApiEmployee[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [employee, setEmployee] = useState<ApiEmployee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, brList, deptList] = await Promise.all([
        rbacService.listEmployees({ page: 1, limit: 100 }),
        rbacService.listBranches(),
        rbacService.listDepartments(),
      ]);
      const list = empRes.items ?? [];
      setAllEmployees(list);
      setBranches(brList);
      setDepartments(deptList);

      const targetId = idParam || list[0]?.id;
      if (targetId) {
        const detail = await rbacService.getEmployeeById(targetId);
        setEmployee(detail);
      } else {
        setEmployee(null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load employee details.'));
    } finally {
      setLoading(false);
    }
  }, [idParam]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAll();
    });
    return () => {
      active = false;
    };
  }, [loadAll]);

  if (loading) {
    return (
      <SuperAdminShell breadcrumb="Employee Management · Details" title="Employee Details" subtitle="Loading employee record...">
        <div className="shadow-card rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
          Loading employee profile...
        </div>
      </SuperAdminShell>
    );
  }

  if (error || !employee) {
    return (
      <SuperAdminShell breadcrumb="Employee Management · Details" title="Employee Details" subtitle="Unable to display employee profile.">
        <AlertBanner tone={error ? 'danger' : 'info'} title={error ? 'Error' : 'No Employees'} message={error || 'Create an employee first to view details.'} />
      </SuperAdminShell>
    );
  }

  return (
    <EmployeeDetailsEditor
      key={employee.id}
      employee={employee}
      allEmployees={allEmployees}
      branches={branches}
      departments={departments}
      onRefresh={loadAll}
    />
  );
}

export default function SuperAdminEmployeeDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading employee profile...
        </div>
      }
    >
      <EmployeeDetailsContent />
    </Suspense>
  );
}
