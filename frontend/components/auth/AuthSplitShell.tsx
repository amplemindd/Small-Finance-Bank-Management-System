import React from 'react';
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel';
import { ShieldCheckIcon } from '@/components/icons/BankingIcons';

export interface AuthSplitShellProps {
  headline: string;
  subtitle: string;
  topRightLabel: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  headline,
  subtitle,
  topRightLabel,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F1F5F9] lg:flex-row">
      <AuthBrandPanel headline={headline} subtitle={subtitle} />

      <main className="flex flex-1 flex-col items-center justify-between gap-6 px-4 py-7 sm:px-8 lg:px-12 lg:py-8">
        {/* Top Status Bar */}
        <div className="flex w-full max-w-[780px] flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#475569]">Small Finance Bank · Secure Portal</span>
          </div>
          <span className="text-xs text-[#64748B]">{topRightLabel}</span>
        </div>

        {/* Centered Auth Card */}
        <div className="shadow-card flex w-full max-w-[480px] flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-9">
          {children}
        </div>

        {/* Bottom Compliance Note */}
        <div className="flex items-center gap-2 text-center text-xs text-[#64748B]">
          <ShieldCheckIcon size={14} className="shrink-0 text-[#64748B]" />
          <span>256-bit TLS Encrypted · Protected Banking Portal</span>
        </div>
      </main>
    </div>
  );
}
