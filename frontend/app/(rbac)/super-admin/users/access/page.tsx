'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftIcon } from '@/components/icons/BankingIcons';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiRole, ApiUser } from '@/types/superAdmin';
import { extractApiError, formatCount, formatDateTime, formatEnumLabel } from '@/utils/superAdminHelpers';

function UserAccessEditor({
  targetUser,
  allUsers,
  roles,
  onRefresh,
}: {
  targetUser: ApiUser;
  allUsers: ApiUser[];
  roles: ApiRole[];
  onRefresh: () => Promise<void>;
}) {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManageRoles = hasPermission('ROLE_MANAGE');
  const canUpdateUser = hasPermission('USER_UPDATE');

  const [accountStatus, setAccountStatus] = useState<'ACTIVE' | 'INACTIVE'>(
    targetUser.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE'
  );
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(
    (targetUser.user_roles ?? []).map((ur) => ur.roles.id)
  );
  const [savingRoles, setSavingRoles] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const toggleRole = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) =>
      checked ? [...new Set([...prev, roleId])] : prev.filter((id) => id !== roleId)
    );
  };

  const handleSaveRoles = async () => {
    if (selectedRoleIds.length === 0) {
      setNotice({
        tone: 'warning',
        title: 'Select at Least One Role',
        message: 'Please select at least one active role before saving.',
      });
      return;
    }
    setSavingRoles(true);
    try {
      await rbacService.assignUserRoles(targetUser.id, selectedRoleIds);
      setNotice({
        tone: 'success',
        title: 'Roles Updated',
        message: `Assigned ${formatCount(selectedRoleIds.length, 'role')} to ${targetUser.username}.`,
      });
      await onRefresh();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Role Assignment Failed', message: extractApiError(err) });
    } finally {
      setSavingRoles(false);
    }
  };

  const handleSaveStatus = async () => {
    setSavingStatus(true);
    try {
      await rbacService.updateUserStatus(targetUser.id, accountStatus);
      setNotice({
        tone: 'success',
        title: 'Account Status Updated',
        message: `${targetUser.username} is now ${formatEnumLabel(accountStatus)}.${accountStatus === 'INACTIVE' ? ' Active sessions revoked.' : ''}`,
      });
      await onRefresh();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Status Update Failed', message: extractApiError(err) });
    } finally {
      setSavingStatus(false);
    }
  };

  const activeRoles = roles.filter((r) => (r.status || 'ACTIVE') === 'ACTIVE');

  return (
    <SuperAdminShell
      breadcrumb={`User Management · User Access (${targetUser.username})`}
      title={`User Access Management — ${targetUser.username}`}
      subtitle="Manage assigned roles and account access status for this user."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <div className="w-52">
            <SelectField
              aria-label="Select user"
              value={targetUser.id}
              onChange={(e) =>
                router.push(`/super-admin/users/access?id=${encodeURIComponent(e.target.value)}`)
              }
              options={allUsers.map((u) => ({ label: `${u.username} (${u.email})`, value: u.id }))}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeftIcon size={15} />}
            onClick={() => router.push('/super-admin/users')}
          >
            Back to Users
          </Button>
          {canManageRoles ? (
            <Button variant="primary" size="sm" disabled={savingRoles} onClick={() => void handleSaveRoles()}>
              {savingRoles ? 'Saving Roles...' : 'Save Role Assignments'}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="shadow-card flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-5">
          <div className="flex flex-col gap-4">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Account & Security Controls</h2>
            <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-[#64748B]">User ID</span>
                <CopyableId value={targetUser.id} prefix="USR" compact={false} />
              </div>
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-[#64748B]">Username</span>
                <span className="font-mono-code font-semibold text-[#0F172A]">{targetUser.username}</span>
              </div>
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-[#64748B]">Email</span>
                <span className="text-[#0F172A]">{targetUser.email}</span>
              </div>
              <div className="flex justify-between gap-2 py-2.5">
                <span className="text-[#64748B]">Last Login</span>
                <span className="font-mono-code text-[#334155]">{formatDateTime(targetUser.last_login_at)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="text-[#64748B]">Current Status</span>
                <Badge tone={targetUser.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(targetUser.status)}</Badge>
              </div>
            </div>

            {canUpdateUser ? (
              <div className="flex flex-col gap-3">
                <SelectField
                  label="Update Status"
                  value={accountStatus}
                  onChange={(e) => setAccountStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                  options={[
                    { label: 'Active — Full Portal Access', value: 'ACTIVE' },
                    { label: 'Inactive — Deactivated (revokes sessions)', value: 'INACTIVE' },
                  ]}
                />
                <Button variant="danger-outline" size="sm" disabled={savingStatus} onClick={() => void handleSaveStatus()}>
                  {savingStatus ? 'Updating Status...' : 'Apply Account Status'}
                </Button>
              </div>
            ) : null}
          </div>
        </section>

        <section className="shadow-card flex flex-col gap-5 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-7">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Assigned Roles & Branch Access Scope
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Active Roles (Editable)
              </span>
              {activeRoles.length === 0 ? (
                <p className="text-xs text-[#64748B]">No active roles available.</p>
              ) : (
                activeRoles.map((role) => (
                  <Checkbox
                    key={role.id}
                    label={role.role_name}
                    checked={selectedRoleIds.includes(role.id)}
                    onChange={(c) => toggleRole(role.id, c)}
                  />
                ))
              )}
            </div>

            <div className="flex flex-col gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Assigned Branches (Read-Only)
              </span>
              {(targetUser.user_branch_access ?? []).length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No specific branch restrictions (Super Admin has enterprise-wide access). To assign a branch, open Employee Details.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {(targetUser.user_branch_access ?? []).map((ub) => (
                    <div key={ub.branches.id} className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs">
                      <span className="font-mono-code font-semibold text-[#0F172A]">{ub.branches.branch_code}</span> · {ub.branches.branch_name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <AlertBanner
            tone="info"
            title="Account Deactivation Effect"
            message="Setting a user account to Inactive immediately revokes all active sessions for that user."
          />
        </section>
      </div>
    </SuperAdminShell>
  );
}

function UserAccessContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get('id');
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [roles, setRoles] = useState<ApiRole[]>([]);
  const [targetUser, setTargetUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usrList, roleList] = await Promise.all([
        rbacService.listUsers(),
        rbacService.listRoles(),
      ]);
      setUsers(usrList);
      setRoles(roleList);

      const targetId = idParam || usrList[0]?.id;
      if (targetId) {
        const detail = await rbacService.getUserById(targetId);
        setTargetUser(detail);
      } else {
        setTargetUser(null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load user access details.'));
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
      <SuperAdminShell breadcrumb="User Management · User Access" title="User Access" subtitle="Loading user access details...">
        <div className="shadow-card rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
          Loading user access controls...
        </div>
      </SuperAdminShell>
    );
  }

  if (error || !targetUser) {
    return (
      <SuperAdminShell breadcrumb="User Management · User Access" title="User Access" subtitle="Unable to load user.">
        <AlertBanner tone={error ? 'danger' : 'info'} title={error ? 'Error' : 'No Users'} message={error || 'No users found.'} />
      </SuperAdminShell>
    );
  }

  return <UserAccessEditor key={targetUser.id} targetUser={targetUser} allUsers={users} roles={roles} onRefresh={loadAll} />;
}

export default function SuperAdminUserAccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading user access controls...
        </div>
      }
    >
      <UserAccessContent />
    </Suspense>
  );
}
