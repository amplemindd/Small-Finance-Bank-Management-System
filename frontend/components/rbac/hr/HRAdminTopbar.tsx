"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useAuth } from "@/hooks/useAuth";

interface HRAdminTopbarProps {
  onOpenDrawer: () => void;
  onSearchChange: (query: string) => void;
}

export function HRAdminTopbar({
  onOpenDrawer,
  onSearchChange,
}: HRAdminTopbarProps) {
  const pathname = usePathname();

  const pageTitle: string = pathname.startsWith("/hr/branch-assignments")
    ? "HR Administration - Branch Assignments"
    : pathname.startsWith("/hr/departments")
      ? "Departments · Organizational Structure"
      : pathname.startsWith("/hr/employees")
        ? "HR Administration - Employees"
        : pathname === "/hr"
          ? "HR Dashboard - Overview"
          : "HR Administration";

  const { user, openLogoutDialog } = useAuth();
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onSearchChange(search.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search, onSearchChange]);

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const role = user?.roles?.includes("HR_ADMIN")
    ? "HR ADMIN"
    : user?.roles?.[0]?.replaceAll("_", " ") || "HR USER";

  const username = user?.username || "HR Administrator";
  const initial = username.charAt(0).toUpperCase();

  const handleSearchKeyDown = (
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Escape") {
      setSearch("");
      searchRef.current?.blur();
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#E2E8F0] bg-white">
      <div className="h-[3px] w-full bg-[#0C1829]" />

      <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">

        {/* LEFT: Hamburger + Page Title */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 xl:hidden"
          >
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="text-[17px] font-bold leading-6 tracking-[-0.35px] text-[#0F172A]">
              {pageTitle}
            </h1>
            <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
              Small Finance Bank Management System
            </p>
          </div>
        </div>

        {/* RIGHT: Search + Role + Logout + User */}
        <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:w-auto sm:justify-end">

          {/* Search */}
          <div className="relative min-w-0 flex-1 sm:w-[260px] sm:flex-none">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search employees or IDs..."
              aria-label="Search employees and employee IDs"
              className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-9 text-[11px] text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] hover:border-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-100"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  searchRef.current?.focus();
                }}
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#64748B] hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>

          {/* HR Admin Role */}
          <div
            className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-[9px] font-bold tracking-[0.045em] text-[#1D4ED8]"
            aria-label={role}
          >
            {role}
          </div>

          {/* Logout */}
          <button
            type="button"
            onClick={() => openLogoutDialog("current")}
            aria-label="Log out of current session"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#FECACA] bg-white px-3.5 text-[11px] font-semibold text-[#B91C1C] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] focus:outline-none focus:ring-2 focus:ring-red-200 focus:ring-offset-1"
          >
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
            Logout
          </button>

          {/* User Details: Desktop only */}
          <div
            className="hidden items-center gap-2 border-l border-slate-200 pl-3 xl:flex"
            aria-label={`Signed in as ${username}`}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-[#E8EEF8] text-sm font-bold text-[#334B70]">
              {initial}
            </div>
            <div className="max-w-[120px]">
              <p className="truncate text-[11px] font-semibold text-slate-800">
                {username}
              </p>
              <p className="text-[10px] text-slate-500">HR Admin</p>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}