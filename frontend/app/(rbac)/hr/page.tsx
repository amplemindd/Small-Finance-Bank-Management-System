"use client";

import React, { useEffect, useState } from "react";

import { HRAdminGuard } from "@/components/rbac/hr/HRAdminGuard";

import { HrDashboardHeaderSection } from "@/components/rbac/hr/HrDashboardHeaderSection";
import { HrDashboardOperationsSection } from "@/components/rbac/hr/HrDashboardOperationsSection";
import { useAuth } from "@/hooks/useAuth";
import { useHRSearch } from "@/context/HRSearchContext";
import { rbacService } from "@/services/rbacService";

import type {
  ApiApprovalRequest,
  ApiAuditLog,
  ApiBranch,
  ApiDepartment,
} from "@/types/superAdmin";

interface DashboardData {
  total: number | null;
  active: number | null;
  branches: ApiBranch[];
  departments: ApiDepartment[];
  branchActive: Record<string, number | null>;
  departmentActive: Record<string, number | null>;
  approvals: ApiApprovalRequest[];
  pendingApprovalTotal: number | null;
  auditLogs: ApiAuditLog[];
}

const initialData: DashboardData = {
  total: null,
  active: null,
  branches: [],
  departments: [],
  branchActive: {},
  departmentActive: {},
  approvals: [],
  pendingApprovalTotal: null,
  auditLogs: [],
};

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  const styles: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    APPROVED: "bg-emerald-50 text-emerald-700",
    PENDING: "bg-amber-50 text-amber-700",
    REJECTED: "bg-rose-50 text-rose-700",
    INACTIVE: "bg-slate-100 text-slate-600",
    SUSPENDED: "bg-rose-50 text-rose-700",
    LOCKED: "bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-bold ${
        styles[normalized] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function PanelHeading({
  title,
  description,
  trailing,
}: {
  title: string;
  description: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
      <div className="min-w-0">
        <h3 className="text-[12px] font-bold text-[#172033]">{title}</h3>
        <p className="mt-0.5 text-[10px] text-slate-500">{description}</p>
      </div>
      {trailing}
    </div>
  );
}

function PanelMessage({
  children,
  type = "empty",
}: {
  children: React.ReactNode;
  type?: "empty" | "error";
}) {
  return (
    <div
      className={`px-4 py-8 text-center text-[11px] ${
        type === "error" ? "text-rose-600" : "text-slate-500"
      }`}
      role={type === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      className="space-y-3 p-4"
      aria-label="Loading data"
      aria-busy="true"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="animate-pulse space-y-2">
          <div className="h-3 w-2/3 rounded bg-slate-100" />
          <div className="h-2 w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function HRAdminDashboardContent() {
    const { isHydrated, isAuthenticated, hasPermission } = useAuth();
  const searchQuery = useHRSearch();

  const canViewEmployees = hasPermission("EMPLOYEE_VIEW");
  const canViewBranches = hasPermission("BRANCH_VIEW");
  const canViewDepartments = hasPermission("DEPARTMENT_MANAGE");

  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleWorkforceAnalytics = () => {
    document.getElementById("hr-workforce-analytics")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      const failures: string[] = [];

      async function safeLoad<T>(
        label: string,
        request: () => Promise<T>,
        fallback: T
      ): Promise<T> {
        try {
          return await request();
        } catch (err) {
          failures.push(
            `${label}: ${
              err instanceof Error ? err.message : "Request failed"
            }`
          );
          return fallback;
        }
      }

      const [
        total,
        active,
        branches,
        departments,
        approvalResult,
        auditResult,
      ] = await Promise.all([
        canViewEmployees
          ? safeLoad(
              "Total employees",
              async () =>
                (
                  await rbacService.listEmployees({
                    search: searchQuery || undefined,
                    page: 1,
                    limit: 1,
                  })
                ).pagination.total,
              null
            )
          : Promise.resolve(null),

        canViewEmployees
          ? safeLoad(
              "Active employees",
              async () =>
                (
                  await rbacService.listEmployees({
                    search: searchQuery || undefined,
                    status: "ACTIVE",
                    page: 1,
                    limit: 1,
                  })
                ).pagination.total,
              null
            )
          : Promise.resolve(null),

        canViewBranches
          ? safeLoad(
              "Branches",
              () => rbacService.listBranches(),
              [] as ApiBranch[]
            )
          : Promise.resolve([] as ApiBranch[]),

        canViewDepartments
          ? safeLoad(
              "Departments",
              () => rbacService.listDepartments(),
              [] as ApiDepartment[]
            )
          : Promise.resolve([] as ApiDepartment[]),

        safeLoad(
          "Pending approvals",
          () =>
            rbacService.listApprovals({
              status: "PENDING",
              page: 1,
              limit: 5,
            }),
          null
        ),

        safeLoad(
          "Audit activity",
          () =>
            rbacService.listAuditLogs({
              page: 1,
              limit: 5,
            }),
          null
        ),
      ]);

      const branchEntries = canViewEmployees
        ? await Promise.all(
            branches.map(async (branch) => {
              const count = await safeLoad(
                `Active employees for ${branch.branch_name}`,
                async () =>
                  (
                    await rbacService.listEmployees({
                      search: searchQuery || undefined,
                      branch_id: branch.id,
                      status: "ACTIVE",
                      page: 1,
                      limit: 1,
                    })
                  ).pagination.total,
                null
              );

              return [branch.id, count] as const;
            })
          )
        : [];

      const departmentEntries = canViewEmployees
        ? await Promise.all(
            departments.map(async (department) => {
              const count = await safeLoad(
                `Active employees for ${department.department_name}`,
                async () =>
                  (
                    await rbacService.listEmployees({
                      search: searchQuery || undefined,
                      department_id: department.id,
                      status: "ACTIVE",
                      page: 1,
                      limit: 1,
                    })
                  ).pagination.total,
                null
              );

              return [department.id, count] as const;
            })
          )
        : [];

      if (cancelled) return;

      setData({
        total,
        active,
        branches,
        departments,
        branchActive: Object.fromEntries(branchEntries),
        departmentActive: Object.fromEntries(departmentEntries),
        approvals: approvalResult?.items ?? [],
        pendingApprovalTotal: approvalResult?.pagination?.total ?? null,
        auditLogs: auditResult?.items ?? [],
      });

      setError(failures.join(" | "));
      setLoading(false);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    isAuthenticated,
    canViewEmployees,
    canViewBranches,
    canViewDepartments,
    searchQuery,
  ]);

  if (!isHydrated || loading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="flex min-h-[35vh] items-center justify-center text-sm text-slate-500">
          <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          Loading HR dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <HrDashboardHeaderSection
        loading={false}
        metrics={[
          {
            label: "Total Employees",
            value: data.total,
            description: "Employee records returned by the API",
            tone: "blue",
          },
          {
            label: "Active Employees",
            value: data.active,
            description: "Active employee records returned by the API",
            tone: "green",
          },
        ]}
        onWorkforceAnalytics={handleWorkforceAnalytics}
      />

      {error && (
        <div
          role="alert"
          className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-800"
        >
          Some dashboard data could not be loaded: {error}
        </div>
      )}

      <section
        id="hr-workforce-analytics"
        aria-label="Workforce analytics"
        className="grid scroll-mt-24 grid-cols-1 gap-3 xl:grid-cols-[1.2fr_0.8fr]"
      >
        <div className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
          <PanelHeading
            title="Branch-wise Staffing Overview"
            description="Active employee counts by branch"
            trailing={
              <span className="shrink-0 text-[10px] font-medium text-slate-500">
                {canViewBranches ? data.branches.length : "—"} branches
              </span>
            }
          />

          {loading ? (
            <PanelSkeleton />
          ) : canViewBranches ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left">
                <caption className="sr-only">
                  Branch records and active employee counts
                </caption>
                <thead className="bg-slate-50">
                  <tr className="text-[9px] font-bold uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-3 py-2.5">Code</th>
                    <th scope="col" className="px-3 py-2.5">Branch Name</th>
                    <th scope="col" className="px-3 py-2.5">Active</th>
                    <th scope="col" className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.branches.map((branch) => (
                    <tr
                      key={branch.id}
                      className="text-[10px] text-slate-700 hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-blue-700">
                        {branch.branch_code}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">
                        {branch.branch_name}
                      </td>
                      <td className="px-3 py-3 font-bold tabular-nums text-slate-900">
                        {canViewEmployees
                          ? data.branchActive[branch.id] ?? "—"
                          : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={branch.status} />
                      </td>
                    </tr>
                  ))}

                  {!data.branches.length && (
                    <tr>
                      <td colSpan={4}>
                        <PanelMessage>
                          No branch records returned by the API.
                        </PanelMessage>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <PanelMessage>Branch access is unavailable.</PanelMessage>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
          <PanelHeading
            title="Department Headcount"
            description="Active employees by department"
          />

          {loading ? (
            <PanelSkeleton />
          ) : canViewDepartments ? (
            <div className="space-y-4 p-4">
              {data.departments.map((department) => {
                const count = data.departmentActive[department.id];

                const percentage =
                  count !== null &&
                  count !== undefined &&
                  data.active !== null &&
                  data.active > 0
                    ? Math.min(100, (count / data.active) * 100)
                    : 0;

                return (
                  <div key={department.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] font-medium text-slate-700">
                        {department.department_name}
                      </span>
                      <span className="shrink-0 text-[10px] font-bold tabular-nums text-slate-800">
                        {canViewEmployees ? count ?? "—" : "—"}
                      </span>
                    </div>

                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-label={`${department.department_name} share of active employees`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(percentage)}
                    >
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="mt-1 text-right text-[9px] text-slate-400">
                      {count !== null &&
                      count !== undefined &&
                      data.active !== null &&
                      data.active > 0
                        ? `${percentage.toFixed(1)}% of active workforce`
                        : "Share unavailable"}
                    </p>
                  </div>
                );
              })}

              {!data.departments.length && (
                <PanelMessage>
                  No department records returned by the API.
                </PanelMessage>
              )}

              {!canViewEmployees && (
                <p className="text-center text-[10px] text-slate-500">
                  Employee counts are unavailable.
                </p>
              )}
            </div>
          ) : (
            <PanelMessage>Department access is unavailable.</PanelMessage>
          )}
        </div>
      </section>

      <HrDashboardOperationsSection
        approvals={data.approvals}
        pendingApprovalTotal={data.pendingApprovalTotal}
        auditLogs={data.auditLogs}
        loading={false}
        approvalError={
          error.includes("Pending approvals")
            ? "Approval data could not be loaded."
            : null
        }
        auditError={
          error.includes("Audit activity")
            ? "Audit activity could not be loaded."
            : null
        }
      />
    </div>
  );
}

export default function HRAdminDashboardPage() {
  return (
    <HRAdminGuard>
      <HRAdminDashboardContent />
    </HRAdminGuard>
  );
}