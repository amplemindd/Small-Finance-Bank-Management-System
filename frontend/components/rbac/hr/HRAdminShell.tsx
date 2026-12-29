"use client";

import React, { useCallback, useState } from "react";
import { HRAdminSidebar } from "@/components/rbac/hr/HRAdminSidebar";
import { HRAdminTopbar } from "@/components/rbac/hr/HRAdminTopbar";
import { HRSearchContext } from "@/context/HRSearchContext";

interface HRAdminShellProps {
  breadcrumb?: string;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showPageHeader?: boolean;
  children: React.ReactNode;
}

export function HRAdminShell({
  breadcrumb = "Dashboard",
  title = "HR Admin Dashboard",
  subtitle = "Workforce operations and organizational overview.",
  actions,
  showPageHeader = true,
  children,
}: HRAdminShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  return (
    <HRSearchContext.Provider value={searchQuery}>
      <div className="min-h-screen bg-[#F8FAFC]">
        <HRAdminSidebar
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />

        <div className="min-h-screen xl:pl-[256px]">
          <HRAdminTopbar
            onOpenDrawer={() => setDrawerOpen(true)}
            onSearchChange={handleSearchChange}
          />

          <main className="w-full px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
            {showPageHeader && (
              <section className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0">
                  <h1 className="text-[22px] font-bold tracking-tight text-[#172033]">
                    {title}
                  </h1>

                  {subtitle && (
                    <p className="mt-1 max-w-3xl text-[13px] leading-5 text-slate-500">
                      {subtitle}
                    </p>
                  )}
                </div>

                {actions && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                  </div>
                )}
              </section>
            )}

            {children}
          </main>
        </div>
      </div>
    </HRSearchContext.Provider>
  );
}
