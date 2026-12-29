'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiPermission, ApiRole } from '@/types/superAdmin';
import {
  extractApiError,
  formatCount,
  formatEnumLabel,
  formatPermissionLabel,
} from '@/utils/superAdminHelpers';

export default function SuperAdminPermissionsMatrixPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('ROLE_MANAGE');

  const [permissions, setPermissions] = useState<ApiPermission[]>([]);
  const [roles, setRoles] = useState<ApiRole[]>([]);
  // roleId -> Set of permissionIds
  const [matrix, setMatrix] = useState<Record<string, Set<string>>>({});
  const [dirtyRoleIds, setDirtyRoleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [permList, roleList] = await Promise.all([
        rbacService.listPermissions(),
        rbacService.listRoles(),
      ]);
      setPermissions(permList);
      setRoles(roleList);
      const next: Record<string, Set<string>> = {};
      roleList.forEach((role) => {
        next[role.id] = new Set(
          (role.role_permissions ?? []).map((rp) => rp.permission_id || rp.permissions.id)
        );
      });
      setMatrix(next);
      setDirtyRoleIds(new Set());
    } catch (err) {
      setError(extractApiError(err, 'Failed to load permissions matrix.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadMatrix();
    });
    return () => {
      active = false;
    };
  }, [loadMatrix]);

  const togglePermission = (role: ApiRole, permissionId: string) => {
    if (!canManage) return;
    if (role.role_code === 'SUPER_ADMIN') {
      setNotice({
        tone: 'warning',
        title: 'Protected System Role',
        message: 'Super Admin permissions are protected to prevent accidental administrative lockout.',
      });
      return;
    }

    setMatrix((prev) => {
      const currentSet = new Set(prev[role.id] ?? []);
      if (currentSet.has(permissionId)) currentSet.delete(permissionId);
      else currentSet.add(permissionId);
      return { ...prev, [role.id]: currentSet };
    });
    setDirtyRoleIds((prev) => {
      const next = new Set(prev);
      next.add(role.id);
      return next;
    });
  };

  const handleSaveMatrix = async () => {
    if (dirtyRoleIds.size === 0) {
      setNotice({ tone: 'info', title: 'No Changes', message: 'Toggle at least one permission cell before saving.' });
      return;
    }
    setSaving(true);
    try {
      const targets = [...dirtyRoleIds];
      await Promise.all(
        targets.map((roleId) =>
          rbacService.assignRolePermissions(roleId, [...(matrix[roleId] ?? [])])
        )
      );
      setNotice({
        tone: 'success',
        title: 'Permission Matrix Saved',
        message: `Updated permissions for ${formatCount(targets.length, 'role')}.`,
      });
      await loadMatrix();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Save Failed', message: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminShell
      breadcrumb="Access Control · Permissions"
      title="Access Control — Role-Based Permission Matrix"
      subtitle="View and configure permissions assigned to each system role."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/access-control/assignments')}>
            Role Assignment
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadMatrix()} disabled={loading || saving}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canManage ? (
            <Button variant="primary" size="sm" disabled={saving || dirtyRoleIds.size === 0} onClick={() => void handleSaveMatrix()}>
              {saving ? 'Saving...' : `Save Matrix${dirtyRoleIds.size > 0 ? ` (${dirtyRoleIds.size})` : ''}`}
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Matrix" message={error} /> : null}

      <AlertBanner
        tone="info"
        title="Role Permission Editor"
        message={
          canManage
            ? 'Click any editable role cell to toggle a permission, then click Save Matrix to apply changes.'
            : 'Read-only view: role management permission is required to modify role permissions.'
        }
      />

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Permission Matrix ({formatCount(permissions.length, 'Permission')} × {formatCount(roles.length, 'Role')})
          </h2>
          <Badge tone={dirtyRoleIds.size > 0 ? 'warning' : 'success'}>
            {dirtyRoleIds.size > 0 ? `${formatCount(dirtyRoleIds.size, 'Role')} Unsaved` : 'All Changes Saved'}
          </Badge>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#64748B]">Loading permission matrix...</div>
        ) : permissions.length === 0 || roles.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#64748B]">No permissions or roles found.</div>
        ) : (
          <div className="overflow-x-auto rounded-[10px] border border-[#E2E8F0]">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                  <th className="px-4 py-3">Permission</th>
                  <th className="px-4 py-3">Module</th>
                  {roles.map((role) => (
                    <th key={role.id} className="px-3 py-3 text-center">
                      <span className={dirtyRoleIds.has(role.id) ? 'text-[#2563EB]' : ''}>
                        {formatEnumLabel(role.role_name || role.role_code)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-xs">
                {permissions.map((perm) => (
                  <tr key={perm.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-[#0F172A]">
                          {perm.permission_name || formatPermissionLabel(perm.permission_code)}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{formatPermissionLabel(perm.permission_code)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#475569]">{perm.module_name}</td>
                    {roles.map((role) => {
                      const allowed = matrix[role.id]?.has(perm.id) ?? false;
                      return (
                        <td key={role.id} className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            disabled={!canManage}
                            onClick={() => togglePermission(role, perm.id)}
                            className="focus:outline-none disabled:cursor-not-allowed cursor-pointer"
                            aria-label={`${perm.permission_name} for ${role.role_name}: ${allowed ? 'Allow' : 'Deny'}`}
                          >
                            {allowed ? (
                              <Badge tone="success">Allow</Badge>
                            ) : (
                              <span className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                                —
                              </span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </SuperAdminShell>
  );
}
