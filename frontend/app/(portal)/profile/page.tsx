'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightIcon } from '@/components/icons/BankingIcons';
import { PortalAuthGuard } from '@/components/portal/PortalAuthGuard';
import { SessionRow } from '@/components/portal/SessionRow';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { formatEnumLabel, formatPermissionLabel } from '@/utils/superAdminHelpers';

export default function MyProfilePage() {
  const router = useRouter();
  const { user, sessions, openLogoutDialog } = useAuth();

  const initials = (user.username || 'US').slice(0, 2).toUpperCase();
  const statusTone = user.status === 'ACTIVE' ? 'success' : 'danger';

  const scalarFields = [
    { label: 'Username', value: user.username },
    { label: 'Email', value: user.email },
    { label: 'Phone Number', value: user.phone ?? 'Not provided' },
  ];

  return (
    <PortalAuthGuard>
      <div className="flex flex-col gap-6">
        {/* Page Title Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
            My Profile
          </h1>
          <p className="text-sm leading-5 text-[#475569]">
            View your account identity, assigned roles, permissions, and active devices.
          </p>
        </div>
        <Badge tone="primary">Verified Account</Badge>
      </div>

      {/* 2-Column Profile Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: /me Identity Fields */}
        <section className="shadow-card flex flex-col justify-between gap-5 rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-5">
          <div className="flex flex-col gap-5">
            {/* Avatar + Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-base font-semibold text-white">
                  {initials}
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-base font-semibold leading-6 text-[#0F172A]">
                    {user.username}
                  </span>
                  <span className="truncate text-xs leading-4 text-[#475569]">{user.email}</span>
                </div>
              </div>
              <Badge tone={statusTone}>{formatEnumLabel(user.status)}</Badge>
            </div>

            {/* Key-Value List of /me Fields */}
            <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-[18px] py-4">
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <span className="text-xs font-medium text-[#64748B]">User ID</span>
                <CopyableId value={user.id} prefix="USR" />
              </div>
              {scalarFields.map((field) => (
                <div
                  key={field.label}
                  className="flex flex-wrap items-center justify-between gap-2 py-1"
                >
                  <span className="text-xs font-medium text-[#64748B]">{field.label}</span>
                  <span className="font-mono-code break-all text-[13px] font-medium text-[#0F172A]">
                    {field.value}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between gap-2 py-1">
                <span className="text-xs font-medium text-[#64748B]">Status</span>
                <Badge tone={statusTone}>{formatEnumLabel(user.status)}</Badge>
              </div>
            </div>
          </div>

          {/* Card Actions: Change Password & Logout */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="primary"
              fullWidth
              rightIcon={<ArrowRightIcon size={16} />}
              onClick={() => router.push('/change-password')}
            >
              Change Password
            </Button>
            <Button
              variant="danger-outline"
              fullWidth
              onClick={() => openLogoutDialog('current')}
            >
              Logout
            </Button>
          </div>
        </section>

        {/* Right Column: Roles, Permissions & Active Refresh Sessions */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Roles & Permissions Card */}
          <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-[22px]">
            <div className="flex flex-col gap-2">
              <h2 className="text-base font-semibold leading-6 tracking-[-0.1px] text-[#0F172A]">
                Assigned Roles
              </h2>
              <div className="flex flex-wrap gap-2">
                {user.roles.length > 0 ? (
                  user.roles.map((role, index) => (
                    <Badge key={role} tone={index === 0 ? 'primary' : 'neutral'}>
                      {formatEnumLabel(role)}
                    </Badge>
                  ))
                ) : (
                  <Badge tone="neutral">No roles assigned</Badge>
                )}
              </div>
            </div>

            <div className="h-px w-full bg-[#E2E8F0]" aria-hidden="true" />

            <div className="flex flex-col gap-2">
              <h2 className="text-base font-semibold leading-6 tracking-[-0.1px] text-[#0F172A]">
                Permissions
              </h2>
              <div className="flex flex-wrap gap-2">
                {user.permissions.length > 0 ? (
                  user.permissions.map((perm) => (
                    <Badge key={perm} tone="neutral">
                      {formatPermissionLabel(perm)}
                    </Badge>
                  ))
                ) : (
                  <Badge tone="neutral">No permissions assigned</Badge>
                )}
              </div>
            </div>
          </section>

          {/* Active Sessions Card */}
          <section className="shadow-card flex flex-1 flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-[22px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold leading-6 tracking-[-0.1px] text-[#0F172A]">
                Active Sessions ({sessions.length})
              </h2>
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => openLogoutDialog('all')}
              >
                Logout All Devices
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              {sessions.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  onRevoke={() => openLogoutDialog('current')}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
    </PortalAuthGuard>
  );
}
