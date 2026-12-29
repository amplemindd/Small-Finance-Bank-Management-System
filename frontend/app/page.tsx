'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { isHydrated, isAuthChecking, isAuthenticated, hasRole } = useAuth();

  useEffect(() => {
    if (!isHydrated || isAuthChecking) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    router.replace(hasRole('SUPER_ADMIN') ? '/super-admin/dashboard' : '/profile');
  }, [isHydrated, isAuthChecking, isAuthenticated, hasRole, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9]">
      <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-subtle">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#2563EB]" />
        <span className="text-sm font-medium text-[#475569]">Loading SFBMS Portal...</span>
      </div>
    </div>
  );
}
