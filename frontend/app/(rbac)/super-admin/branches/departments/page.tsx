'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayersIcon, PlusIcon, SearchIcon, UserCheckIcon, UsersIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { InputField } from '@/components/ui/InputField';
import { KpiCard } from '@/components/ui/KpiCard';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiDepartment, ApiEmployee } from '@/types/superAdmin';
import { extractApiError, formatDateTime } from '@/utils/superAdminHelpers';

export default function SuperAdminDepartmentsPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('DEPARTMENT_MANAGE');

  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [employeesTotal, setEmployeesTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dCode, setDCode] = useState('');
  const [dName, setDName] = useState('');
  const [dDesc, setDDesc] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [depts, empRes] = await Promise.all([
        rbacService.listDepartments(),
        rbacService.listEmployees({ page: 1, limit: 100 }),
      ]);
      setDepartments(depts);
      setEmployees(empRes.items ?? []);
      setEmployeesTotal(empRes.pagination?.total ?? 0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch departments.'));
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

  const staffCountByDept = useMemo(() => {
    const map = new Map<string, number>();
    employees.forEach((e) => {
      map.set(e.department_id, (map.get(e.department_id) ?? 0) + 1);
    });
    return map;
  }, [employees]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departments.filter((d) => {
      if (!q) return true;
      return (
        (d.department_code || '').toLowerCase().includes(q) ||
        d.department_name.toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q)
      );
    });
  }, [departments, query]);

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (dCode.trim().length < 2 || dName.trim().length < 2) {
      setFormError('Department code and name (min 2 chars) are required.');
      return;
    }

    setSaving(true);
    try {
      const created = await rbacService.createDepartment({
        department_code: dCode.trim().toUpperCase(),
        department_name: dName.trim(),
        description: dDesc.trim() || null,
      });
      setModalOpen(false);
      setDCode('');
      setDName('');
      setDDesc('');
      setNotice({
        tone: 'success',
        title: 'Department Created',
        message: `${created.department_code} (${created.department_name}) created successfully.`,
      });
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to create department.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ApiDepartment>[] = [
    {
      key: 'code',
      header: 'Dept Code',
      render: (r) => <span className="font-mono-code font-medium text-[#0F172A]">{r.department_code || '—'}</span>,
    },
    {
      key: 'name',
      header: 'Department Name',
      render: (r) => <span className="font-semibold text-[#0F172A]">{r.department_name}</span>,
    },
    { key: 'desc', header: 'Description', render: (r) => r.description || '—' },
    { key: 'staff', header: 'Staff (loaded)', render: (r) => staffCountByDept.get(r.id) ?? 0 },
    { key: 'created', header: 'Created', render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.created_at)}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={() => router.push(`/super-admin/employees?dept=${encodeURIComponent(r.id)}`)}
          className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
        >
          View Staff ({staffCountByDept.get(r.id) ?? 0})
        </button>
      ),
    },
  ];

  const staffedDepts = departments.filter((d) => (staffCountByDept.get(d.id) ?? 0) > 0).length;

  return (
    <SuperAdminShell
      breadcrumb="Branch Management · Departments"
      title="Branch Management — Departments"
      subtitle="Manage organizational departments and their assigned employees."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/employees')}>
            Employees
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canManage ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon size={15} />}
              onClick={() => {
                setFormError(null);
                setModalOpen(true);
              }}
            >
              Add Department
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Departments" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Departments" value={String(departments.length)} meta="Registered departments" tone="primary" icon={<LayersIcon size={17} />} />
        <KpiCard label="With Active Staff" value={`${staffedDepts} / ${departments.length}`} meta="Departments with employees" tone="success" icon={<UserCheckIcon size={17} />} />
        <KpiCard label="Total Employees" value={String(employeesTotal)} meta="Across all branches" tone="primary" icon={<UsersIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-md">
            <label htmlFor="dept-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="dept-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search department code, name, or description..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading departments...</div>
        ) : (
          <DataTable data={filtered} columns={columns} rowKey={(r) => r.id} emptyMessage="No departments created yet." />
        )}
      </section>

      <ConfirmModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title="Add Department"
        subtitle="Create a new organizational department."
        badgeLabel="New Department"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="dept-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Creating...' : 'Create Department'}
            </Button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleAddDept} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Department Error" message={formError} /> : null}
          <InputField label="Department Code" placeholder="e.g. OPS" value={dCode} onChange={(e) => setDCode(e.target.value)} />
          <InputField label="Department Name" placeholder="e.g. Operations" value={dName} onChange={(e) => setDName(e.target.value)} />
          <InputField label="Description (Optional)" placeholder="Department responsibilities" value={dDesc} onChange={(e) => setDDesc(e.target.value)} />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
