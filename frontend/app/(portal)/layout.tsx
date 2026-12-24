'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LogoutDialog } from '@/components/portal/LogoutDialog';
import { PortalNavbar } from '@/components/layout/PortalNavbar';
import { useAuth } from '@/hooks/useAuth';

export default function PortalRouteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const { isHydrated, isAuthChecking, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isHydrated && !isAuthChecking && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isHydrated, isAuthChecking, isAuthenticated, router]);

  const isReady = isHydrated && !isAuthChecking && isAuthenticated;

  return (
    <div className="flex min-h-screen flex-col bg-[#F1F5F9]">
      {isReady && <PortalNavbar />}
      <main
        className={
          isReady
            ? 'mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-8 lg:px-24 lg:py-8'
            : 'flex flex-1'
        }
      >
        {children}
      </main>
      {isReady && <LogoutDialog />}
    </div>
  );
}
