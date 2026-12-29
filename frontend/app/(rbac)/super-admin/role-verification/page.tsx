'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Legacy route kept as a direct redirect so bookmarked links never 404.
 * Authorization is enforced centrally by SuperAdminGuard in `(rbac)/super-admin/layout.tsx`.
 */
export default function SuperAdminRoleVerificationRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/super-admin/dashboard');
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9]">
      <div className="shadow-subtle flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#2563EB]" />
        <span className="text-sm font-medium text-[#475569]">Redirecting to Super Admin Dashboard...</span>
      </div>
    </div>
  );
}
