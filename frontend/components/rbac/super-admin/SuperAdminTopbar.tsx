'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOutIcon } from '@/components/icons/BankingIcons';
import { BellIcon, MenuIcon, SearchIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';

export interface SuperAdminTopbarProps {
  breadcrumb: string;
  unreadNotifications?: number;
  onOpenDrawer: () => void;
}

export function SuperAdminTopbar({
  breadcrumb,
  unreadNotifications,
  onOpenDrawer,
}: SuperAdminTopbarProps) {
  const router = useRouter();
  const { user, openLogoutDialog } = useAuth();
  const [quickQuery, setQuickQuery] = useState('');

  const scopeBadgeText =
    user.branchIds.length > 0
      ? `Super Admin · ${user.branchIds.length} Branches`
      : 'Super Admin · All Branches';

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickQuery.trim();
    const q = raw.toLowerCase();
    if (!q) return;
    const encoded = encodeURIComponent(raw);
    if (q.includes('branch') || q.startsWith('br')) {
      router.push(`/super-admin/branches?q=${encoded}`);
    } else if (q.includes('emp')) {
      router.push(`/super-admin/employees?q=${encoded}`);
    } else if (q.includes('audit') || q.includes('log')) {
      router.push(`/super-admin/operations/audit-logs?q=${encoded}`);
    } else if (q.includes('role') || q.includes('perm')) {
      router.push('/super-admin/access-control/roles');
    } else {
      router.push(`/super-admin/users?q=${encoded}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-7">
      {/* Left: Drawer Button (Tablet/Mobile) + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] xl:hidden cursor-pointer"
        >
          <MenuIcon size={18} />
        </button>

        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold leading-5 text-[#0F172A]">
            {breadcrumb}
          </span>
          <span className="hidden truncate text-[11px] leading-4 text-[#64748B] sm:block">
            Small Finance Bank Management System · Super Admin Portal
          </span>
        </div>
      </div>

      {/* Right: Quick Search + Role Scope Pill + Bell + Logout */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <form
          onSubmit={handleQuickSearch}
          className="hidden h-9 w-60 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 xl:flex"
        >
          <span className="text-[#64748B]">
            <SearchIcon size={15} />
          </span>
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search branches, users, logs..."
            className="w-full bg-transparent text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />
        </form>

        <div className="hidden md:block">
          <Badge tone="primary">{scopeBadgeText}</Badge>
        </div>

        <Link
          href="/super-admin/system/notifications"
          aria-label="Notifications"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="text-[#475569]">
            <BellIcon size={15} />
          </span>
          {typeof unreadNotifications === 'number' && unreadNotifications > 0 ? (
            <span>{unreadNotifications}</span>
          ) : null}
        </Link>

        <Button
          variant="danger-outline"
          size="sm"
          rightIcon={<LogOutIcon size={14} />}
          onClick={() => openLogoutDialog('current')}
        >
          Logout
        </Button>
      </div>
    </header>
  );
}
