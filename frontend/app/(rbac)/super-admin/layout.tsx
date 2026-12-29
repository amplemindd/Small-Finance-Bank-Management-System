'use client';

import React from 'react';
import { LogoutDialog } from '@/components/portal/LogoutDialog';
import { SuperAdminGuard } from '@/components/rbac/super-admin/SuperAdminGuard';
import { useAuth } from '@/hooks/useAuth';

export default function SuperAdminRouteGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isHydrated, isAuthChecking, isAuthenticated } = useAuth();
  const isReady = isHydrated && !isAuthChecking && isAuthenticated;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <SuperAdminGuard>{children}</SuperAdminGuard>
      {isReady ? <LogoutDialog /> : null}
    </div>
  );
}
