'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BuildingIcon, LogOutIcon, UserIcon } from '@/components/icons/BankingIcons';
import {
  ActivityIcon,
  ArrowLeftRightIcon,
  BarChartIcon,
  BellIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  ClockIcon,
  DashboardIcon,
  HistoryIcon,
  LayersIcon,
  MapPinIcon,
  RadioIcon,
  ShieldIcon,
  SlidersIcon,
  TerminalIcon,
  UserCheckIcon,
  UserCogIcon,
  UsersIcon,
  XCircleIcon,
} from '@/components/rbac/super-admin/SuperAdminIcons';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { formatTechnicalLabel } from '@/utils/superAdminHelpers';

interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface SidebarGroup {
  id: string;
  label: string;
  basePrefix: string;
  icon: React.ReactNode;
  items: SidebarNavItem[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    basePrefix: '/super-admin/dashboard',
    icon: <DashboardIcon size={16} />,
    items: [
      { label: 'Overview', href: '/super-admin/dashboard', icon: <DashboardIcon size={15} /> },
      { label: 'Banking Statistics', href: '/super-admin/dashboard/statistics', icon: <BarChartIcon size={15} /> },
      { label: 'System Activity', href: '/super-admin/dashboard/activity', icon: <ActivityIcon size={15} /> },
    ],
  },
  {
    id: 'branches',
    label: 'Branch Management',
    basePrefix: '/super-admin/branches',
    icon: <BuildingIcon size={16} />,
    items: [
      { label: 'Branches', href: '/super-admin/branches', icon: <BuildingIcon size={15} /> },
      { label: 'Banking Outlets', href: '/super-admin/branches/outlets', icon: <MapPinIcon size={15} /> },
      { label: 'Departments', href: '/super-admin/branches/departments', icon: <LayersIcon size={15} /> },
    ],
  },
  {
    id: 'employees',
    label: 'Employee Management',
    basePrefix: '/super-admin/employees',
    icon: <UsersIcon size={16} />,
    items: [
      { label: 'Employees', href: '/super-admin/employees', icon: <UsersIcon size={15} /> },
      { label: 'Employee Details', href: '/super-admin/employees/details', icon: <UserCheckIcon size={15} /> },
    ],
  },
  {
    id: 'users',
    label: 'User Management',
    basePrefix: '/super-admin/users',
    icon: <UserIcon size={16} />,
    items: [
      { label: 'Users', href: '/super-admin/users', icon: <UserIcon size={15} /> },
      { label: 'User Access', href: '/super-admin/users/access', icon: <UserCogIcon size={15} /> },
    ],
  },
  {
    id: 'access-control',
    label: 'Access Control',
    basePrefix: '/super-admin/access-control',
    icon: <ShieldIcon size={16} />,
    items: [
      { label: 'Roles', href: '/super-admin/access-control/roles', icon: <ShieldIcon size={15} /> },
      { label: 'Permissions', href: '/super-admin/access-control/permissions', icon: <LayersIcon size={15} /> },
      { label: 'Role Assignment', href: '/super-admin/access-control/assignments', icon: <UserCogIcon size={15} /> },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    basePrefix: '/super-admin/operations',
    icon: <ClipboardCheckIcon size={16} />,
    items: [
      { label: 'Approval Requests', href: '/super-admin/operations/approvals', icon: <ClipboardCheckIcon size={15} /> },
      { label: 'Pending Approvals', href: '/super-admin/operations/pending-approvals', icon: <ClockIcon size={15} /> },
      { label: 'Staff Transfer Requests', href: '/super-admin/operations/staff-transfers', icon: <ArrowLeftRightIcon size={15} /> },
      { label: 'Operational Monitoring', href: '/super-admin/operations/monitoring', icon: <RadioIcon size={15} /> },
      { label: 'Audit Logs', href: '/super-admin/operations/audit-logs', icon: <HistoryIcon size={15} /> },
    ],
  },
  {
    id: 'system',
    label: 'System',
    basePrefix: '/super-admin/system',
    icon: <SlidersIcon size={16} />,
    items: [
      { label: 'System Configuration', href: '/super-admin/system/configuration', icon: <SlidersIcon size={15} /> },
      { label: 'Notifications', href: '/super-admin/system/notifications', icon: <BellIcon size={15} /> },
      { label: 'Security Settings', href: '/super-admin/system/security', icon: <ShieldIcon size={15} /> },
      { label: 'Login Activity', href: '/super-admin/system/login-activity', icon: <ActivityIcon size={15} /> },
      { label: 'System Logs', href: '/super-admin/system/logs', icon: <TerminalIcon size={15} /> },
    ],
  },
];

export interface SuperAdminSidebarProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function SuperAdminSidebar({ drawerOpen, onCloseDrawer }: SuperAdminSidebarProps) {
  const pathname = usePathname();
  const { user, openLogoutDialog } = useAuth();

  const defaultExpandedId = useMemo(() => {
    const found = SIDEBAR_GROUPS.find((g) => pathname.startsWith(g.basePrefix));
    return found?.id ?? 'dashboard';
  }, [pathname]);

  const [manualOpen, setManualOpen] = useState<{ pathname: string; groupId: string } | null>(
    null
  );
  const openGroupId =
    manualOpen && manualOpen.pathname === pathname ? manualOpen.groupId : defaultExpandedId;

  const initials = (user.username || 'SA').slice(0, 2).toUpperCase();
  const roleLabel = formatTechnicalLabel(user.roles[0] || 'SUPER_ADMIN');

  const sidebarBody = (
    <aside
      aria-label="Super Admin navigation"
      className="flex h-full w-[264px] shrink-0 flex-col justify-between border-r border-[#1E293B] bg-[#0B1526]"
    >
      {/* Top: Brand + Collapsible Modules */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#1E293B] px-5">
          <Link href="/super-admin/dashboard" onClick={onCloseDrawer} className="focus:outline-none">
            <BrandLogo theme="dark" />
          </Link>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close navigation drawer"
            className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#111F38] hover:text-white xl:hidden cursor-pointer"
          >
            <XCircleIcon size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-4">
          {SIDEBAR_GROUPS.map((group) => {
            const isGroupRouteActive = pathname.startsWith(group.basePrefix);
            const isExpanded = openGroupId === group.id;

            return (
              <div key={group.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setManualOpen((prev) => {
                      const currentOpen =
                        prev && prev.pathname === pathname ? prev.groupId : defaultExpandedId;
                      return {
                        pathname,
                        groupId: currentOpen === group.id ? '' : group.id,
                      };
                    })
                  }
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                    isGroupRouteActive
                      ? 'text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:bg-[#111F38]/70 hover:text-[#E2E8F0]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isGroupRouteActive ? 'text-[#60A5FA]' : 'text-[#64748B]'}>
                      {group.icon}
                    </span>
                    <span>{group.label}</span>
                  </span>
                  <span className={isGroupRouteActive ? 'text-[#93C5FD]' : 'text-[#64748B]'}>
                    {isExpanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                  </span>
                </button>

                {isExpanded ? (
                  <div className="flex flex-col gap-0.5 pl-3">
                    {group.items.map((item) => {
                      const isActive = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={onCloseDrawer}
                          className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-[13px] transition-colors ${
                            isActive
                              ? 'border-[#60A5FA]/30 bg-[#1E3A8A]/35 font-medium text-[#F8FAFC]'
                              : 'border-transparent font-normal text-[#94A3B8] hover:bg-[#111F38]/70 hover:text-[#F8FAFC]'
                          }`}
                        >
                          <span className={isActive ? 'text-[#60A5FA]' : 'text-[#64748B]'}>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer User Card */}
      <div className="shrink-0 border-t border-[#1E293B] p-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#1E293B] bg-[#111F38] px-3 py-2.5">
          <Link
            href="/profile"
            onClick={onCloseDrawer}
            className="flex min-w-0 items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3B82F6]/35 bg-[#1D4ED8]/35 text-xs font-semibold text-[#93C5FD]">
              {initials}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold text-[#F8FAFC]">
                {user.username || 'User'}
              </span>
              <span className="truncate text-[11px] text-[#94A3B8]">
                {roleLabel} · All Branches
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => openLogoutDialog('current')}
            aria-label="Logout"
            title="Logout"
            className="rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white cursor-pointer"
          >
            <LogOutIcon size={16} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (xl+: 1280px+ keeps 1024px tablet as drawer per Figma SA-R1/SA-R2) */}
      <div className="hidden xl:sticky xl:top-0 xl:block xl:h-screen xl:shrink-0">
        {sidebarBody}
      </div>

      {/* Tablet / Mobile Navigation Drawer (SA-R2) */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 flex xl:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-[1px]"
            onClick={onCloseDrawer}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarBody}</div>
        </div>
      ) : null}
    </>
  );
}
