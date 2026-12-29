'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, LockIcon } from '@/components/icons/BankingIcons';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { registerRbacUnauthorizedHandler } from '@/utils/rbacApiClient';
import { formatEnumLabel } from '@/utils/superAdminHelpers';

export function SuperAdminGuard({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const {
    isHydrated,
    isAuthChecking,
    isAuthenticated,
    user,
    hasRole,
    refreshProfile,
    openLogoutDialog,
  } = useAuth();

  useEffect(() => {
    if (isHydrated && !isAuthChecking && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isHydrated, isAuthChecking, isAuthenticated, router]);

  const refreshInFlightRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    const unregister = registerRbacUnauthorizedHandler((status) => {
      if (status !== 401 || refreshInFlightRef.current) return;

      // Delegate session verification/refresh to AuthContext -> apiClient (single refresh source)
      refreshInFlightRef.current = refreshProfile()
        .then(() => undefined)
        .catch(() => {
          router.replace('/login');
        })
        .finally(() => {
          refreshInFlightRef.current = null;
        });
    });
    return unregister;
  }, [refreshProfile, router]);

  if (!isHydrated || isAuthChecking || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-[#F1F5F9]">
        <div className="shadow-subtle flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#2563EB]" />
          <span className="text-sm font-medium text-[#475569]">
            Verifying Super Admin clearance...
          </span>
        </div>
      </div>
    );
  }

  if (!hasRole('SUPER_ADMIN')) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-[#F1F5F9] p-4">
        <div className="shadow-card flex w-full max-w-130 flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]">
              <LockIcon size={20} />
            </div>
            <Badge tone="danger">403 · Access Restricted</Badge>
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-[22px] font-bold leading-7.5 tracking-[-0.3px] text-[#0F172A]">
              Super Admin Clearance Required
            </h1>
            <p className="text-sm leading-5 text-[#475569]">
              Your account ({user.username || user.email}) is authenticated, but only users with the{' '}
              <span className="font-semibold text-[#0F172A]">Super Admin</span> role
              can access the Super Admin portal.
            </p>
          </div>

          <AlertBanner
            tone="warning"
            title="Current Role Assignment"
            message={
              user.roles.length > 0
                ? `Assigned roles: ${user.roles.map(formatEnumLabel).join(', ')}`
                : 'No RBAC roles are currently assigned to this account.'
            }
          />

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="primary"
              fullWidth
              leftIcon={<ArrowLeftIcon size={16} />}
              onClick={() => router.push('/profile')}
            >
              Back to My Profile
            </Button>
            <Button
              variant="danger-outline"
              fullWidth
              onClick={() => openLogoutDialog('current')}
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
