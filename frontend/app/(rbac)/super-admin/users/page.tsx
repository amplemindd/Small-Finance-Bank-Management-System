'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LockIcon, MailIcon, UserIcon } from '@/components/icons/BankingIcons';
import { PlusIcon, SearchIcon, UserCheckIcon, UsersIcon, XCircleIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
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
import type { ApiUser } from '@/types/superAdmin';
import { extractApiError, formatDateTime, formatEnumLabel, formatTechnicalLabel } from '@/utils/superAdminHelpers';
import { evaluatePasswordPolicy, validateEmail } from '@/utils/validation';

function UsersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasPermission } = useAuth();
  const canCreateUser = hasPermission('USER_CREATE');
  const canUpdateUser = hasPermission('USER_UPDATE');

  const [users, setUsers] = useState<ApiUser[]>([]);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  // Create user modal (POST /api/v1/users)
  const [createOpen, setCreateOpen] = useState(false);
  const [pUsername, setPUsername] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Edit user modal (PATCH /api/v1/users/:id)
  const [editTarget, setEditTarget] = useState<ApiUser | null>(null);
  const [eEmail, setEEmail] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await rbacService.listUsers();
      setUsers(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch system users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadUsers();
    });
    return () => {
      active = false;
    };
  }, [loadUsers]);

  const roleCodes = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      (u.user_roles ?? []).forEach((ur) => set.add(ur.roles.role_code));
    });
    return [...set].sort();
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const roles = (u.user_roles ?? []).map((ur) => ur.roles.role_code);
      if (roleFilter === 'UNASSIGNED' && roles.length > 0) return false;
      if (roleFilter !== 'ALL' && roleFilter !== 'UNASSIGNED' && !roles.includes(roleFilter)) {
        return false;
      }
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter, statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (pUsername.trim().length < 3) {
      setApiError('Username is required and must be at least 3 characters.');
      return;
    }
    const emailCheck = validateEmail(pEmail);
    if (!emailCheck.valid) {
      setApiError(emailCheck.error || 'Enter a valid official email address.');
      return;
    }
    const passwordCheck = evaluatePasswordPolicy(pPassword);
    if (!passwordCheck.valid) {
      setApiError(passwordCheck.error || 'Password does not meet security requirements.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await rbacService.createUser({
        username: pUsername.trim(),
        email: pEmail.trim(),
        phone: pPhone.trim() || undefined,
        password: pPassword,
      });
      setNotice({
        tone: 'success',
        title: 'User Created',
        message: `User "${created.username}" created. Assign roles in User Access.`,
      });
      setCreateOpen(false);
      setPUsername('');
      setPEmail('');
      setPPhone('');
      setPPassword('');
      await loadUsers();
    } catch (err) {
      setApiError(extractApiError(err, 'Unable to create user.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (user: ApiUser) => {
    setEditTarget(user);
    setEEmail(user.email);
    setEPhone(user.phone ?? '');
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError(null);
    const emailCheck = validateEmail(eEmail);
    if (!emailCheck.valid) {
      setEditError(emailCheck.error || 'Invalid email.');
      return;
    }
    setEditSaving(true);
    try {
      await rbacService.updateUser(editTarget.id, {
        email: eEmail.trim(),
        phone: ePhone.trim() || null,
      });
      setEditTarget(null);
      setNotice({ tone: 'success', title: 'User Updated', message: `Updated profile for ${editTarget.username}.` });
      await loadUsers();
    } catch (err) {
      setEditError(extractApiError(err, 'Failed to update user.'));
    } finally {
      setEditSaving(false);
    }
  };

  const toggleStatus = async (user: ApiUser) => {
    const nextStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await rbacService.updateUserStatus(user.id, nextStatus);
      setNotice({
        tone: 'success',
        title: `User Marked ${formatEnumLabel(nextStatus)}`,
        message: `${user.username} status is now ${formatEnumLabel(nextStatus)}.${nextStatus === 'INACTIVE' ? ' Active sessions revoked.' : ''}`,
      });
      await loadUsers();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Status Update Failed', message: extractApiError(err) });
    }
  };

  const columns: DataTableColumn<ApiUser>[] = [
    {
      key: 'username',
      header: 'Username',
      render: (r) => <span className="font-mono-code font-semibold text-[#0F172A]">{r.username}</span>,
    },
    {
      key: 'email',
      header: 'Email & Phone',
      render: (r) => (
        <div className="flex flex-col">
          <span className="text-[#0F172A]">{r.email}</span>
          <span className="font-mono-code text-xs text-[#64748B]">{r.phone || '—'}</span>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Roles',
      render: (r) => {
        const roles = (r.user_roles ?? []).map((ur) => ur.roles.role_code);
        return roles.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {roles.map((code) => (
              <Badge key={code} tone="primary">{formatTechnicalLabel(code)}</Badge>
            ))}
          </div>
        ) : (
          <Badge tone="neutral">Unassigned</Badge>
        );
      },
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (r) => <span className="font-mono-code text-xs text-[#475569]">{formatDateTime(r.last_login_at)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(r.status)}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-3 text-xs font-semibold">
          <button
            type="button"
            onClick={() => router.push(`/super-admin/users/access?id=${encodeURIComponent(r.id)}`)}
            className="text-[#2563EB] hover:underline cursor-pointer"
          >
            Access
          </button>
          {canUpdateUser ? (
            <>
              <button type="button" onClick={() => openEdit(r)} className="text-[#0F172A] hover:underline cursor-pointer">
                Edit
              </button>
              <button
                type="button"
                onClick={() => void toggleStatus(r)}
                className={`${r.status === 'ACTIVE' ? 'text-[#B91C1C]' : 'text-[#047857]'} hover:underline cursor-pointer`}
              >
                {r.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  const activeCount = users.filter((u) => u.status === 'ACTIVE').length;
  const lockedCount = users.filter((u) => u.status === 'LOCKED' || u.status === 'SUSPENDED').length;
  const inactiveCount = users.filter((u) => u.status === 'INACTIVE').length;

  return (
    <SuperAdminShell
      breadcrumb="User Management · Users"
      title="User Management — System Users"
      subtitle="Manage employee accounts, contact details, access status, and assigned roles."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/users/access')}>
            User Access
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadUsers()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canCreateUser ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon size={15} />}
              onClick={() => {
                setApiError(null);
                setCreateOpen(true);
              }}
            >
              Provision User
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Users" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total System Users" value={String(users.length)} meta="All user accounts" tone="primary" icon={<UsersIcon size={17} />} />
        <KpiCard label="Active Users" value={String(activeCount)} meta={users.length ? `${Math.round((activeCount / users.length) * 100)}% Active` : '—'} tone="success" icon={<UserCheckIcon size={17} />} />
        <KpiCard label="Locked / Suspended" value={String(lockedCount)} meta="Account lockout state" tone={lockedCount > 0 ? 'danger' : 'success'} icon={<LockIcon size={17} />} />
        <KpiCard label="Inactive Accounts" value={String(inactiveCount)} meta="Deactivated users" tone="warning" icon={<XCircleIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="users-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="users-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search username or email..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { label: 'All Roles', value: 'ALL' },
                ...roleCodes.map((c) => ({ label: formatTechnicalLabel(c), value: c })),
                { label: 'Unassigned', value: 'UNASSIGNED' },
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
                { label: 'Locked', value: 'LOCKED' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading users...</div>
        ) : (
          <DataTable data={filtered} columns={columns} rowKey={(r) => r.id} emptyMessage="No users found." />
        )}
      </section>

      {/* Provision User Modal */}
      <ConfirmModal
        open={createOpen}
        onClose={() => {
          if (submitting) return;
          setApiError(null);
          setCreateOpen(false);
        }}
        title="Provision System User"
        subtitle="Create a new employee login account."
        badgeLabel="New User"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={submitting} onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="provision-user-form" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Creating User...' : 'Create System User'}
            </Button>
          </>
        }
      >
        <form id="provision-user-form" onSubmit={handleCreateSubmit} className="flex flex-col gap-3.5">
          {apiError ? <AlertBanner tone="danger" title="User Provisioning Failed" message={apiError} /> : null}
          <InputField label="Username" placeholder="e.g. snehal_bm" leftIcon={<UserIcon size={16} />} value={pUsername} onChange={(e) => setPUsername(e.target.value)} />
          <InputField label="Official Email" type="email" placeholder="e.g. snehal@sfbms.in" leftIcon={<MailIcon size={16} />} value={pEmail} onChange={(e) => setPEmail(e.target.value)} />
          <InputField label="Phone Number (Optional)" placeholder="e.g. 9876543210" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
          <InputField label="Temporary Password" isPassword placeholder="Min 8 chars, upper, lower, digit, symbol" leftIcon={<LockIcon size={16} />} value={pPassword} onChange={(e) => setPPassword(e.target.value)} />
        </form>
      </ConfirmModal>

      {/* Edit User Modal */}
      <ConfirmModal
        open={Boolean(editTarget)}
        onClose={() => !editSaving && setEditTarget(null)}
        title={`Edit User · ${editTarget?.username ?? ''}`}
        subtitle="Update email address and phone number."
        badgeLabel="Edit User"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={editSaving} onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" form="edit-user-form" variant="primary" size="sm" disabled={editSaving}>
              {editSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form id="edit-user-form" onSubmit={handleEditSubmit} className="flex flex-col gap-3.5">
          {editError ? <AlertBanner tone="danger" title="Update Failed" message={editError} /> : null}
          <InputField label="Email" type="email" value={eEmail} onChange={(e) => setEEmail(e.target.value)} />
          <InputField label="Phone (Optional)" value={ePhone} onChange={(e) => setEPhone(e.target.value)} />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}

export default function SuperAdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading users...
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
