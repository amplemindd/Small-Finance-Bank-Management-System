'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircleIcon } from '@/components/icons/BankingIcons';
import { LayersIcon, PlusIcon, SearchIcon, ShieldIcon, UsersIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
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
import type { ApiPermission, ApiRole, ApiUser } from '@/types/superAdmin';
import { extractApiError, formatEnumLabel, formatTechnicalLabel } from '@/utils/superAdminHelpers';

export default function SuperAdminRolesPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('ROLE_CREATE');
  const canManage = hasPermission('ROLE_MANAGE');

  const [roles, setRoles] = useState<ApiRole[]>([]);
  const [permissions, setPermissions] = useState<ApiPermission[]>([]);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ApiRole | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [rCode, setRCode] = useState('');
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rStatus, setRStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roleList, permList, usrList] = await Promise.all([
        rbacService.listRoles(),
        rbacService.listPermissions(),
        rbacService.listUsers(),
      ]);
      setRoles(roleList);
      setPermissions(permList);
      setUsers(usrList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch roles.'));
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

  const userCountByRoleId = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => {
      (u.user_roles ?? []).forEach((ur) => {
        map.set(ur.roles.id, (map.get(ur.roles.id) ?? 0) + 1);
      });
    });
    return map;
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((r) => {
      if (typeFilter === 'SYSTEM' && !r.is_system_role) return false;
      if (typeFilter === 'CUSTOM' && r.is_system_role) return false;
      if (!q) return true;
      return (
        r.role_code.toLowerCase().includes(q) ||
        r.role_name.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
      );
    });
  }, [roles, query, typeFilter]);

  const openCreate = () => {
    setEditTarget(null);
    setFormError(null);
    setRCode('');
    setRName('');
    setRDesc('');
    setRStatus('ACTIVE');
    setModalOpen(true);
  };

  const openEdit = (role: ApiRole) => {
    setEditTarget(role);
    setFormError(null);
    setRCode(role.role_code);
    setRName(role.role_name);
    setRDesc(role.description ?? '');
    setRStatus((role.status as 'ACTIVE' | 'INACTIVE') || 'ACTIVE');
    setModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!editTarget && rCode.trim().length < 2) {
      setFormError('Role code is required (min 2 characters).');
      return;
    }
    if (rName.trim().length < 2) {
      setFormError('Role name is required.');
      return;
    }

    setSaving(true);
    try {
      if (editTarget) {
        const updated = await rbacService.updateRole(editTarget.id, {
          role_name: rName.trim(),
          description: rDesc.trim() || null,
          ...(editTarget.is_system_role ? {} : { status: rStatus }),
        });
        setNotice({ tone: 'success', title: 'Role Updated', message: `Updated ${updated.role_name}.` });
      } else {
        const created = await rbacService.createRole({
          role_code: rCode.trim().toUpperCase(),
          role_name: rName.trim(),
          description: rDesc.trim() || null,
        });
        setNotice({ tone: 'success', title: 'Role Created', message: `Created role ${created.role_name}.` });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save role.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ApiRole>[] = [
    {
      key: 'code',
      header: 'Role',
      render: (r) => <span className="font-semibold text-[#0F172A]">{formatEnumLabel(r.role_code)}</span>,
    },
    {
      key: 'name',
      header: 'Display Title & Description',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#0F172A]">{r.role_name}</span>
          <span className="text-xs text-[#64748B]">{r.description || '—'}</span>
        </div>
      ),
    },
    {
      key: 'perms',
      header: 'Permissions',
      render: (r) => (
        <span className="font-mono-code font-medium">
          {r.role_permissions?.length ?? 0} / {permissions.length}
        </span>
      ),
    },
    { key: 'users', header: 'Users', render: (r) => userCountByRoleId.get(r.id) ?? 0 },
    {
      key: 'type',
      header: 'Type',
      render: (r) => <Badge tone={r.is_system_role ? 'primary' : 'neutral'}>{r.is_system_role ? 'System' : 'Custom'}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={(r.status || 'ACTIVE') === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(r.status || 'ACTIVE')}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-3 text-xs font-semibold">
          {canManage ? (
            <button type="button" onClick={() => openEdit(r)} className="text-[#0F172A] hover:underline cursor-pointer">
              Edit
            </button>
          ) : null}
          <button type="button" onClick={() => router.push('/super-admin/access-control/permissions')} className="text-[#2563EB] hover:underline cursor-pointer">
            Matrix
          </button>
          <button type="button" onClick={() => router.push('/super-admin/access-control/assignments')} className="text-[#0F172A] hover:underline cursor-pointer">
            Assign
          </button>
        </div>
      ),
    },
  ];

  const activeRolesCount = roles.filter((r) => (r.status || 'ACTIVE') === 'ACTIVE').length;

  return (
    <SuperAdminShell
      breadcrumb="Access Control · Roles"
      title="Access Control — System Roles"
      subtitle="Manage system roles, descriptions, and assigned permission counts."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/access-control/permissions')}>
            Permission Matrix
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canCreate ? (
            <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={openCreate}>
              Create Role
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Roles" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Roles" value={String(roles.length)} meta="System + Custom" tone="primary" icon={<ShieldIcon size={17} />} />
        <KpiCard label="Active Roles" value={`${activeRolesCount} / ${roles.length}`} meta="Currently active" tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Total Permissions" value={String(permissions.length)} meta="Available permissions" tone="primary" icon={<LayersIcon size={17} />} />
        <KpiCard label="Total Users" value={String(users.length)} meta="Registered users" tone="success" icon={<UsersIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label htmlFor="roles-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="roles-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search role code, name, or description..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <SelectField
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { label: 'All Role Types', value: 'ALL' },
                { label: 'System Roles', value: 'SYSTEM' },
                { label: 'Custom Roles', value: 'CUSTOM' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading roles...</div>
        ) : (
          <DataTable data={filtered} columns={columns} rowKey={(r) => r.id} emptyMessage="No roles found." />
        )}
      </section>

      <ConfirmModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editTarget ? `Edit Role · ${formatTechnicalLabel(editTarget.role_name)}` : 'Create Custom Role'}
        subtitle={
          editTarget
            ? 'Update role name, description, and status.'
            : 'Create a new custom role for access control.'
        }
        badgeLabel={editTarget ? 'Edit Role' : 'New Role'}
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="role-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : editTarget ? 'Save Changes' : 'Create Role'}
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={handleSaveRole} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Role Error" message={formError} /> : null}
          <InputField label="Role Code" placeholder="e.g. COMPLIANCE_OFFICER" value={rCode} disabled={Boolean(editTarget)} onChange={(e) => setRCode(e.target.value)} />
          <InputField label="Role Name" placeholder="e.g. Compliance Officer" value={rName} onChange={(e) => setRName(e.target.value)} />
          <InputField label="Description (Optional)" placeholder="Role responsibilities" value={rDesc} onChange={(e) => setRDesc(e.target.value)} />
          {editTarget && !editTarget.is_system_role ? (
            <SelectField
              label="Status"
              value={rStatus}
              onChange={(e) => setRStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
            />
          ) : null}
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
