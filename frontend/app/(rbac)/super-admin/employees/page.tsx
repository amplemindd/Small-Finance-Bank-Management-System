'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftRightIcon, PlusIcon, SearchIcon, UserCheckIcon, UsersIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { InputField } from '@/components/ui/InputField';
import { KpiCard } from '@/components/ui/KpiCard';
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type {
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  ApiUser,
  EmployeeStatusValue,
} from '@/types/superAdmin';
import { extractApiError, formatCount, formatDateOnly, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

function EmployeesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('EMPLOYEE_MANAGE');

  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [users, setUsers] = useState<ApiUser[]>([]);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [branchFilter, setBranchFilter] = useState(searchParams.get('branch') || 'ALL');
  const [deptFilter, setDeptFilter] = useState(searchParams.get('dept') || 'ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [eUserId, setEUserId] = useState('');
  const [eBranchId, setEBranchId] = useState('');
  const [eDeptId, setEDeptId] = useState('');
  const [eCode, setECode] = useState('');
  const [eFirst, setEFirst] = useState('');
  const [eLast, setELast] = useState('');
  const [eDesig, setEDesig] = useState('');
  const [eJoinDate, setEJoinDate] = useState(new Date().toISOString().slice(0, 10));
  const [eManagerId, setEManagerId] = useState('');
  const [eStatus, setEStatus] = useState<EmployeeStatusValue>('ACTIVE');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [empRes, brList, deptList, usrList] = await Promise.all([
        rbacService.listEmployees({
          branch_id: branchFilter !== 'ALL' ? branchFilter : undefined,
          department_id: deptFilter !== 'ALL' ? deptFilter : undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          search: query.trim() || undefined,
          page: 1,
          limit: 100,
        }),
        rbacService.listBranches(),
        rbacService.listDepartments(),
        rbacService.listUsers(),
      ]);
      setEmployees(empRes.items ?? []);
      setTotalCount(empRes.pagination?.total ?? 0);
      setBranches(brList);
      setDepartments(deptList);
      setUsers(usrList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch employees.'));
    } finally {
      setLoading(false);
    }
  }, [branchFilter, deptFilter, statusFilter, query]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const unlinkedUsers = useMemo(() => {
    const linkedIds = new Set(employees.map((e) => e.user_id).filter(Boolean));
    return users.filter((u) => !linkedIds.has(u.id));
  }, [users, employees]);

  const openAdd = () => {
    setFormError(null);
    setEUserId(unlinkedUsers[0]?.id ?? '');
    setEBranchId(branches.find((b) => b.status === 'ACTIVE')?.id ?? branches[0]?.id ?? '');
    setEDeptId(departments[0]?.id ?? '');
    setECode('');
    setEFirst('');
    setELast('');
    setEDesig('');
    setEJoinDate(new Date().toISOString().slice(0, 10));
    setEManagerId('');
    setEStatus('ACTIVE');
    setAddOpen(true);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!eUserId || !eBranchId || !eDeptId) {
      setFormError('Select a linked user, branch, and department.');
      return;
    }
    if (eCode.trim().length < 2 || !eFirst.trim() || !eLast.trim() || eDesig.trim().length < 2) {
      setFormError('Employee code, first name, last name, and designation are required.');
      return;
    }
    if (!eJoinDate || Number.isNaN(Date.parse(eJoinDate))) {
      setFormError('Provide a valid joining date (YYYY-MM-DD).');
      return;
    }

    setSaving(true);
    try {
      const created = await rbacService.createEmployee({
        user_id: eUserId,
        branch_id: eBranchId,
        department_id: eDeptId,
        employee_code: eCode.trim().toUpperCase(),
        first_name: eFirst.trim(),
        last_name: eLast.trim(),
        designation: eDesig.trim(),
        joining_date: eJoinDate,
        reporting_manager_id: eManagerId || null,
        status: eStatus,
      });
      setAddOpen(false);
      setNotice({
        tone: 'success',
        title: 'Employee Created',
        message: `${created.employee_code} (${created.first_name} ${created.last_name}) linked and primary branch access assigned.`,
      });
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to create employee.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ApiEmployee>[] = [
    {
      key: 'empId',
      header: 'Emp Code',
      render: (r) => <span className="font-mono-code font-medium text-[#0F172A]">{r.employee_code || '—'}</span>,
    },
    {
      key: 'name',
      header: 'Full Name & Designation',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#0F172A]">{r.first_name} {r.last_name}</span>
          <span className="text-xs text-[#64748B]">{r.designation}</span>
        </div>
      ),
    },
    {
      key: 'dept',
      header: 'Department',
      render: (r) => r.departments?.department_name ?? '—',
    },
    {
      key: 'branch',
      header: 'Branch',
      render: (r) => (r.branches ? `${r.branches.branch_code} · ${r.branches.branch_name}` : '—'),
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (r) => <span className="font-mono-code text-xs text-[#475569]">{formatDateOnly(r.joining_date)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          tone={
            r.status === 'ACTIVE'
              ? 'success'
              : r.status === 'ON_LEAVE'
              ? 'warning'
              : 'danger'
          }
        >
          {formatEnumLabel(r.status || 'ACTIVE')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={() => router.push(`/super-admin/employees/details?id=${encodeURIComponent(r.id)}`)}
          className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
        >
          View Details
        </button>
      ),
    },
  ];

  const activeCount = employees.filter((e) => e.status === 'ACTIVE').length;
  const onLeaveCount = employees.filter((e) => e.status === 'ON_LEAVE').length;
  const linkedUsersCount = employees.filter((e) => Boolean(e.user_id)).length;

  return (
    <SuperAdminShell
      breadcrumb="Employee Management · Employees"
      title="Employee Management — Employees"
      subtitle="Manage employee records, branch assignments, and department details."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/operations/staff-transfers')}>
            Transfer Requests
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canManage ? (
            <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={openAdd}>
              Add Employee
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Employees" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Employees" value={String(totalCount)} meta="All employee records" tone="primary" icon={<UsersIcon size={17} />} />
        <KpiCard label="Active Staff" value={String(activeCount)} meta="In current view" tone="success" icon={<UserCheckIcon size={17} />} />
        <KpiCard label="Linked System Users" value={String(linkedUsersCount)} meta={formatCount(unlinkedUsers.length, 'unlinked user')} tone="primary" icon={<UsersIcon size={17} />} />
        <KpiCard label="On Leave" value={String(onLeaveCount)} meta="Currently on leave" tone="warning" icon={<ArrowLeftRightIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="emp-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="emp-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Code, name, designation..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              options={[
                { label: 'All Branches', value: 'ALL' },
                ...branches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id })),
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Department"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              options={[
                { label: 'All Departments', value: 'ALL' },
                ...departments.map((d) => ({ label: d.department_name, value: d.id })),
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <SelectField
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: 'All', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'On Leave', value: 'ON_LEAVE' },
                { label: 'Inactive', value: 'INACTIVE' },
                { label: 'Terminated', value: 'TERMINATED' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading employees...</div>
        ) : (
          <DataTable data={employees} columns={columns} rowKey={(r) => r.id} emptyMessage="No employees found." />
        )}
      </section>

      <ConfirmModal
        open={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        title="Add Employee Record"
        subtitle="Create an employee profile and assign primary branch access."
        badgeLabel="New Employee"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" form="add-emp-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Creating...' : 'Create Employee'}
            </Button>
          </>
        }
      >
        <form id="add-emp-form" onSubmit={handleAddEmployee} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Employee Error" message={formError} /> : null}
          <SelectField
            label="Linked System User"
            value={eUserId}
            onChange={(e) => setEUserId(e.target.value)}
            options={
              unlinkedUsers.length > 0
                ? unlinkedUsers.map((u) => ({ label: `${u.username} (${u.email})`, value: u.id }))
                : [{ label: 'All users already linked — create a user first', value: '' }]
            }
          />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Employee Code" placeholder="EMP001" value={eCode} onChange={(e) => setECode(e.target.value)} />
            <InputField label="Designation" placeholder="Branch Officer" value={eDesig} onChange={(e) => setEDesig(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="First Name" placeholder="Rahul" value={eFirst} onChange={(e) => setEFirst(e.target.value)} />
            <InputField label="Last Name" placeholder="Sharma" value={eLast} onChange={(e) => setELast(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <SelectField
              label="Assigned Branch"
              value={eBranchId}
              onChange={(e) => setEBranchId(e.target.value)}
              options={branches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id }))}
            />
            <SelectField
              label="Department"
              value={eDeptId}
              onChange={(e) => setEDeptId(e.target.value)}
              options={departments.map((d) => ({ label: d.department_name, value: d.id }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Joining Date" type="date" value={eJoinDate} onChange={(e) => setEJoinDate(e.target.value)} />
            <SelectField
              label="Initial Status"
              value={eStatus}
              onChange={(e) => setEStatus(e.target.value as EmployeeStatusValue)}
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'On Leave', value: 'ON_LEAVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
            />
          </div>
          <SelectField
            label="Reporting Manager (Optional)"
            value={eManagerId}
            onChange={(e) => setEManagerId(e.target.value)}
            options={[
              { label: 'None', value: '' },
              ...employees.map((emp) => ({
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

export default function SuperAdminEmployeesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading employees...
        </div>
      }
    >
      <EmployeesContent />
    </Suspense>
  );
}
