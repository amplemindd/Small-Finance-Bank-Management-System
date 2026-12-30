"use client";

import React from "react";
import { LogoutDialog } from "@/components/portal/LogoutDialog";
import { HRAdminShell } from "@/components/rbac/hr/HRAdminShell";
import { useAuth } from "@/hooks/useAuth";

export default function HRAdminRouteGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isHydrated, isAuthChecking, isAuthenticated } = useAuth();

  const isReady = isHydrated && !isAuthChecking && isAuthenticated;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <HRAdminShell showPageHeader={false}>
        {children}
      </HRAdminShell>

      {isReady ? <LogoutDialog /> : null}
    </div>
  );
}