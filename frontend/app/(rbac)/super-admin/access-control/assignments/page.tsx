'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@/components/icons/BankingIcons';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiAuditLog, ApiRole, ApiUser } from '@/types/superAdmin';
import { extractApiError, formatDateTime, formatTechnicalLabel } from '@/utils/superAdminHelpers';

export default function SuperAdminRoleAssignmentPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('ROLE_MANAGE');

  const [users, setUsers] = useState<ApiUser[]>([]);
  const [roles, setRoles] = useState<ApiRole[]>([]);
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usrList, roleList, auditRes] = await Promise.all([
        rbacService.listUsers(),
        rbacService.listRoles(),
        rbacService.listAuditLogs({ action: 'USER_ROLES_ASSIGNED', page: 1, limit: 20 }),
      ]);
      setUsers(usrList);
      setRoles(roleList);
      setLogs(auditRes.items ?? []);

      setSelectedUserId((prev) => {
        const chosen = usrList.find((u) => u.id === prev) ?? usrList[0];
        if (chosen) {
          setSelectedRoleIds((chosen.user_roles ?? []).map((ur) => ur.roles.id));
          return chosen.id;
        }
        return '';
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load role assignment data.'));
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

  const handleUserChange = (userId: string) => {
    setSelectedUserId(userId);
    const found = users.find((u) => u.id === userId);
    setSelectedRoleIds((found?.user_roles ?? []).map((ur) => ur.roles.id));
  };

  const toggleRole = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) =>
      checked ? [...new Set([...prev, roleId])] : prev.filter((id) => id !== roleId)
    );
  };

  const handleAssignRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    if (selectedRoleIds.length === 0) {
      setNotice({ tone: 'warning', title: 'Select Role', message: 'Select at least one active role to assign.' });
      return;
    }

    setSaving(true);
    try {
      const updated = await rbacService.assignUserRoles(selectedUserId, selectedRoleIds);
      setNotice({
        tone: 'success',
        title: 'Roles Assigned',
        message: `Updated roles for ${updated.username}.`,
      });
      await loadData();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Assignment Failed', message: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const activeRoles = roles.filter((r) => (r.status || 'ACTIVE') === 'ACTIVE');

  const columns: DataTableColumn<ApiAuditLog>[] = [
    {
      key: 'id',
      header: 'Reference',
      render: (r) => <CopyableId value={r.id} prefix="LOG" />,
    },
    {
      key: 'actor',
      header: 'Assigned By',
      render: (r) => <span className="font-medium text-[#0F172A]">{r.users?.username ?? 'System'}</span>,
    },
    {
      key: 'entity',
      header: 'Target User',
      render: (r) => {
        const match = users.find((u) => u.id === r.entity_id);
        if (match) {
          return (
            <div className="flex flex-col">
              <span className="font-medium text-[#0F172A]">{match.username}</span>
              <span className="text-[11px] text-[#64748B]">{match.email}</span>
            </div>
          );
        }
        return r.entity_id ? <CopyableId value={r.entity_id} prefix="USR" /> : '—';
      },
    },
    {
      key: 'newRoles',
      header: 'Assigned Roles',
      render: (r) => {
        const list = Array.isArray(r.new_values?.roles) ? (r.new_values!.roles as string[]) : [];
        return list.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {list.map((code) => (
              <Badge key={code} tone="primary">{formatTechnicalLabel(code)}</Badge>
            ))}
          </div>
        ) : (
          '—'
        );
      },
    },
    { key: 'date', header: 'Timestamp', render: (r) => formatDateTime(r.created_at) },
    { key: 'ip', header: 'IP Address', render: (r) => <span className="font-mono-code text-xs">{r.ip_address || '—'}</span> },
  ];

  return (
    <SuperAdminShell
      breadcrumb="Access Control · Role Assignment"
      title="Access Control — Role Assignment"
      subtitle="Assign or update system roles for users with full audit tracking."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <Button variant="outline" size="sm" leftIcon={<ArrowLeftIcon size={15} />} onClick={() => router.push('/super-admin/access-control/roles')}>
          Back to Roles
        </Button>
      }
    >
      {error ? <AlertBanner tone="danger" title="Load Error" message={error} /> : null}

      <AlertBanner
        tone="warning"
        title="Audit Trail Active"
        message="Updating roles replaces all current roles on the selected user and records the change in the audit trail."
      />

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-[15px] font-semibold text-[#0F172A]">Assign Roles to User</h2>
        {loading ? (
          <div className="py-8 text-center text-sm text-[#64748B]">Loading users and roles...</div>
        ) : (
          <form onSubmit={handleAssignRoles} className="flex flex-col gap-4">
            <div className="max-w-md">
              <SelectField
                label="Target User"
                value={selectedUserId}
                onChange={(e) => handleUserChange(e.target.value)}
                options={users.map((u) => ({
                  label: `${u.username} (${u.email})`,
                  value: u.id,
                }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeRoles.map((role) => (
                <Checkbox
                  key={role.id}
                  label={role.role_name}
                  checked={selectedRoleIds.includes(role.id)}
                  onChange={(c) => toggleRole(role.id, c)}
                />
              ))}
            </div>

            {canManage ? (
              <div className="flex justify-end">
                <Button type="submit" variant="primary" disabled={saving || !selectedUserId}>
                  {saving ? 'Saving Assignment...' : 'Save Role Assignment'}
                </Button>
              </div>
            ) : null}
          </form>
        )}
      </section>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-[15px] font-semibold text-[#0F172A]">Recent Role Assignment Audit Trail</h2>
        <DataTable
          data={logs}
          columns={columns}
          rowKey={(r) => r.id}
          emptyMessage="No role assignment audit events recorded yet."
        />
      </section>
    </SuperAdminShell>
  );
}
