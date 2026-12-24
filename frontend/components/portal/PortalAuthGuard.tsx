'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';

export function PortalAuthGuard({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isHydrated, isAuthChecking, isAuthenticated } = useAuth();

  if (!isHydrated || isAuthChecking || !isAuthenticated) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F1F5F9]">
        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-subtle">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#2563EB]" />
          <span className="text-sm font-medium text-[#475569]">Verifying session...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
