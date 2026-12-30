
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

import { DashboardIcon } from "@/components/rbac/super-admin/SuperAdminIcons";
import { LogOutIcon } from "@/components/icons/BankingIcons";

interface HRAdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function SettingsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V4a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2.9Z" />
    </svg>
  );
}

function EmployeesIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function DepartmentsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="5" rx="1" />
      <rect x="2" y="16" width="6" height="5" rx="1" />
      <rect x="16" y="16" width="6" height="5" rx="1" />
      <path d="M12 8v4M5 16v-4h14v4M19 12v4" />
    </svg>
  );
}

function BranchAssignmentsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20V5l8-3 8 3v15" />
      <path d="M8 20v-5h8v5" />
      <path d="M8 9h.01M16 9h.01M12 9h.01" />
      <path d="M2 20h20" />
    </svg>
  );
}

function getInitials(username: string) {
  const parts = username
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return username.slice(0, 2).toUpperCase() || "HR";
}

const navItemClasses = (isActive: boolean) =>
  [
    "group relative flex min-h-[43px] w-full items-center gap-3",
    "rounded-xl border px-3.5",
    "text-[12px] transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2",
    "focus-visible:ring-blue-400 focus-visible:ring-offset-2",
    "focus-visible:ring-offset-[#0B132B]",
    isActive
      ? "border-[#263B63] bg-[#162544] font-semibold text-white ring-1 ring-[#263B63] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      : "border-transparent font-medium text-[#B5C0D0] hover:border-[#263B63] hover:bg-[#13223D] hover:text-white",
    "active:border-[#263B63] active:bg-[#162544] active:text-white",
  ].join(" ");

const navIconClasses = (isActive: boolean) =>
  `shrink-0 transition-colors duration-150 ${isActive
    ? "text-[#60A5FA]"
    : "text-[#94A3B8] group-hover:text-[#60A5FA]"
  }`;

function isRouteActive(pathname: string, href: string) {
  if (href === "/hr") return pathname === "/hr";

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HRAdminSidebar({
  isOpen,
  onClose,
}: HRAdminSidebarProps) {
  const pathname = usePathname();
  const { user, openLogoutDialog } = useAuth();

  const username = user?.username || "HR Administrator";

  const roleLabel = user?.roles?.includes("HR_ADMIN")
    ? "HR Admin"
    : user?.roles?.[0]?.replaceAll("_", " ") || "Portal User";

  const initials = getInitials(username);

  const dashboardActive = isRouteActive(pathname, "/hr");
  const employeesActive = isRouteActive(pathname, "/hr/employees");
  const departmentsActive = isRouteActive(pathname, "/hr/departments");
  const branchAssignmentsActive = isRouteActive(
    pathname,
    "/hr/branch-assignments"
  );
  const approvalsActive = isRouteActive(pathname, "/hr/approvals");
  const profileActive = isRouteActive(pathname, "/profile");

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-[1px] xl:hidden"
        />
      )}

      <aside
        aria-label="HR administration sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[256px] flex-col border-r border-white/[0.07] bg-[#0B132B] text-white shadow-[8px_0_30px_rgba(2,12,27,0.16)] transition-transform duration-200 ease-out xl:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Branding */}
        <div className="flex h-[88px] shrink-0 items-center gap-3 border-b border-white/[0.08] px-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] shadow-[0_4px_12px_rgba(37,99,235,0.28)]">
            <svg
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 9 9-6 9 6" />
              <path d="M4 10h16" />
              <path d="M5 20h14" />
              <path d="M7 10v9M12 10v9M17 10v9" />
              <path d="M3 21h18" />
            </svg>
          </div>

          <div className="min-w-0">
            <p className="text-[13px] font-bold leading-5 tracking-[-0.2px] text-white">
              Small Finance Bank
            </p>
            <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#94A3B8]">
              Management System
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label="HR administration navigation"
          className="flex-1 overflow-y-auto px-3 py-6"
        >
          <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.17em] text-[#64748B]">
            Workspace
          </p>

          <div className="space-y-1.5">
            <Link
              href="/hr"
              onClick={onClose}
              aria-current={dashboardActive ? "page" : undefined}
              className={navItemClasses(dashboardActive)}
            >
              {dashboardActive && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#60A5FA]" />
              )}

              <span className={navIconClasses(dashboardActive)}>
                <DashboardIcon size={18} />
              </span>

              <span className="whitespace-nowrap">Dashboard</span>
            </Link>

            <Link
              href="/hr/employees"
              onClick={onClose}
              aria-current={employeesActive ? "page" : undefined}
              className={navItemClasses(employeesActive)}
            >
              {employeesActive && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#60A5FA]" />
              )}

              <span className={navIconClasses(employeesActive)}>
                <EmployeesIcon size={18} />
              </span>

              <span className="whitespace-nowrap">Employees</span>
            </Link>

            <Link
              href="/hr/departments"
              onClick={onClose}
              aria-current={departmentsActive ? "page" : undefined}
              className={navItemClasses(departmentsActive)}
            >
              {departmentsActive && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#60A5FA]" />
              )}

              <span className={navIconClasses(departmentsActive)}>
                <DepartmentsIcon size={18} />
              </span>

              <span className="whitespace-nowrap">Departments</span>
            </Link>

            <Link
              href="/hr/branch-assignments"
              onClick={onClose}
              aria-current={branchAssignmentsActive ? "page" : undefined}
              className={navItemClasses(branchAssignmentsActive)}
            >
              {branchAssignmentsActive && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#60A5FA]" />
              )}

              <span className={navIconClasses(branchAssignmentsActive)}>
                <BranchAssignmentsIcon size={18} />
              </span>

              <span className="whitespace-nowrap">Branch Assignments</span>
            </Link>

            <Link
  href="/hr/approvals"
  onClick={onClose}
  aria-current={approvalsActive ? "page" : undefined}
  className={navItemClasses(approvalsActive)}
>
  {approvalsActive && (
    <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#60A5FA]" />
  )}

  <span className={navIconClasses(approvalsActive)}>
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3h8l4 4v14H4V3h4Z" />
      <path d="M14 3v5h6M8 13h8M8 17h5" />
      <path d="m8 9 1.5 1.5L12 8" />
    </svg>
  </span>

  <span className="whitespace-nowrap">Approvals</span>
</Link>

            <Link
              href="/profile"
              onClick={onClose}
              aria-current={profileActive ? "page" : undefined}
              className={navItemClasses(profileActive)}
            >
              <span className={navIconClasses(profileActive)}>
                <SettingsIcon size={18} />
              </span>

              <span className="whitespace-nowrap">Profile / Settings</span>
            </Link>
          </div>
        </nav>

        {/* User information */}
        <div className="shrink-0 border-t border-white/[0.08] p-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.09] bg-[#151F38] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-300/20 bg-[#2563EB] text-[12px] font-bold tracking-wide text-white shadow-sm">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold text-white">
                {username}
              </p>
              <p className="mt-1 truncate text-[9px] font-medium text-[#94A3B8]">
                {roleLabel}
              </p>
            </div>

            <button
              type="button"
              aria-label="Log out of current session"
              title="Logout"
              onClick={() => openLogoutDialog("current")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <LogOutIcon size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
