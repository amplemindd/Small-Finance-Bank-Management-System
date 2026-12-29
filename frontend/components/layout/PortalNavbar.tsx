'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LockIcon, LogOutIcon, ShieldCheckIcon, UserIcon } from '@/components/icons/BankingIcons';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export function PortalNavbar() {
  const pathname = usePathname();
  const { user, hasRole, openLogoutDialog } = useAuth();

  const initials = (user.username || 'US').slice(0, 2).toUpperCase();

  const navItems = [
    ...(hasRole('SUPER_ADMIN')
      ? [
          {
            href: '/super-admin/dashboard',
            label: 'Super Admin',
            icon: <ShieldCheckIcon size={16} />,
            active: pathname.startsWith('/super-admin'),
          },
        ]
      : []),
    {
      href: '/profile',
      label: 'My Profile',
      icon: <UserIcon size={16} />,
      active: pathname === '/profile',
    },
    {
      href: '/change-password',
      label: 'Change Password',
      icon: <LockIcon size={16} />,
      active: pathname === '/change-password',
    },
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex min-h-[72px] w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-16">
        {/* Left: Brand + Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/profile" className="focus:outline-none">
            <BrandLogo theme="light" />
          </Link>

          <div className="hidden h-7 w-px bg-[#E2E8F0] sm:block" aria-hidden="true" />

          <nav aria-label="Primary portal navigation" className="flex items-center gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors ${
                  item.active
                    ? 'bg-[#EFF6FF] font-medium text-[#2563EB]'
                    : 'font-normal text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Right: User Chip + Logout Button */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-2.5 pr-3.5 sm:inline-flex">
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#2563EB] text-xs font-medium text-white">
              {initials}
            </span>
            <span className="text-xs font-medium text-[#0F172A]">{user.username}</span>
          </div>

          <Button
            variant="danger-outline"
            size="sm"
            rightIcon={<LogOutIcon size={15} />}
            onClick={() => openLogoutDialog('current')}
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
