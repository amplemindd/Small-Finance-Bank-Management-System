'use client';

import React, { useState } from 'react';
import { SuperAdminSidebar } from '@/components/rbac/super-admin/SuperAdminSidebar';
import { SuperAdminTopbar } from '@/components/rbac/super-admin/SuperAdminTopbar';
import { AlertBanner, type AlertTone } from '@/components/ui/AlertBanner';

export interface SuperAdminNotice {
  tone: AlertTone;
  title: string;
  message: string;
}

export interface SuperAdminShellProps {
  breadcrumb: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  notice?: SuperAdminNotice | null;
  previewNotice?: string | null;
  onDismissNotice?: () => void;
  children: React.ReactNode;
}

export function SuperAdminShell({
  breadcrumb,
  title,
  subtitle,
  actions,
  notice,
  previewNotice,
  onDismissNotice,
  children,
}: SuperAdminShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeNotice: SuperAdminNotice | null =
    notice ??
    (previewNotice
      ? { tone: 'info', title: 'Notice', message: previewNotice }
      : null);

  return (
    <div className="flex min-h-screen w-full bg-[#F8FAFC]">
      <SuperAdminSidebar drawerOpen={drawerOpen} onCloseDrawer={() => setDrawerOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <SuperAdminTopbar
          breadcrumb={breadcrumb}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-5 px-4 py-6 sm:px-7">
          {/* Page Header Strip */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
                {title}
              </h1>
              <p className="text-[13px] leading-5 text-[#64748B]">{subtitle}</p>
            </div>
            {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
          </div>

          {activeNotice ? (
            <div className="flex items-start gap-2">
              <AlertBanner
                tone={activeNotice.tone}
                title={activeNotice.title}
                message={activeNotice.message}
              />
              {onDismissNotice ? (
                <button
                  type="button"
                  onClick={onDismissNotice}
                  className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Dismiss
                </button>
              ) : null}
            </div>
          ) : null}

          {children}
        </main>
      </div>
    </div>
  );
}
