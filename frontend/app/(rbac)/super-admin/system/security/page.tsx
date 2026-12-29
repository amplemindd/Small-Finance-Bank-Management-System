'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StructuredDetailsCard } from '@/components/rbac/super-admin/StructuredDetailsCard';
import { SuperAdminShell } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiSystemParameter } from '@/types/superAdmin';
import { extractApiError, formatDateTime, formatTechnicalLabel } from '@/utils/superAdminHelpers';

export default function SuperAdminSecuritySettingsPage() {
  const router = useRouter();
  const { openLogoutDialog } = useAuth();
  const [params, setParams] = useState<ApiSystemParameter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadParams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await rbacService.listSystemParameters();
      setParams(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load security configuration parameters.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadParams();
    });
    return () => {
      active = false;
    };
  }, [loadParams]);

  return (
    <SuperAdminShell
      breadcrumb="System · Security Settings"
      title="System — Security Settings & Policies"
      subtitle="Review active security policies and manage session revocation controls."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/system/login-activity')}>
            Login Activity
          </Button>
          <Button variant="primary" size="sm" onClick={() => router.push('/super-admin/system/configuration')}>
            Manage Parameters
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Load Failed" message={error} /> : null}

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Configured Security & System Parameters ({params.length})
          </h2>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-[#64748B]">Loading parameters...</div>
        ) : params.length === 0 ? (
          <p className="py-6 text-sm text-[#64748B]">
            No system parameters defined yet. Configure policies in System Configuration.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {params.map((p) => (
              <div key={p.id} className="flex flex-col gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">{formatTechnicalLabel(p.parameter_key)}</span>
                  <Badge tone={p.is_active ? 'success' : 'neutral'}>{p.is_active ? 'Active' : 'Inactive'}</Badge>
                </div>
                <StructuredDetailsCard data={p.parameter_value} emptyMessage="No value set." />
                <p className="text-xs text-[#64748B]">{p.description || 'No description'} · Effective {formatDateTime(p.effective_from)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <AlertBanner
          tone="danger"
          title="Active Session Management"
          message="You can sign out from all devices for your own account below, or deactivate an individual user account in User Management to revoke all of their active sessions."
        />
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/users')}>
            Go to User Management
          </Button>
          <Button variant="danger-outline" size="sm" onClick={() => openLogoutDialog('all')}>
            Revoke My Sessions (All Devices)
          </Button>
        </div>
      </section>
    </SuperAdminShell>
  );
}
