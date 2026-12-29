
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useHRSearch } from "@/context/HRSearchContext";
import { useAuth } from "@/hooks/useAuth";
import { rbacService } from "@/services/rbacService";
import type {
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  CreateDepartmentPayload,
} from "@/types/superAdmin";
import { extractApiError } from "@/utils/superAdminHelpers";

type DepartmentMetrics = {
  activeEmployees: number;
  branchIds: string[];
};

function escapeCsv(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function HRDepartmentsPage() {
  const globalSearch = useHRSearch();
  const { hasPermission } = useAuth();

  const canManage = hasPermission("DEPARTMENT_MANAGE");

  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [metrics, setMetrics] = useState<Record<string, DepartmentMetrics>>({});
  const [branches, setBranches] = useState<ApiBranch[]>([]);

  const [loading, setLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // Load actual department records.
  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await rbacService.listDepartments();
      setDepartments(result ?? []);
    } catch (err) {
      setDepartments([]);
      setError(extractApiError(err, "Unable to load departments."));
    } finally {
      setLoading(false);
    }
  }, []);

  // Retrieve every employee page. Do not calculate metrics from only
  // the first page, because that would produce incomplete counts.
  const loadDepartmentMetrics = useCallback(async () => {
    setMetricsLoading(true);
    setMetricsError(null);

    try {
      const [branchRecords, firstPage] = await Promise.all([
        rbacService.listBranches(),
        rbacService.listEmployees({ page: 1, limit: 100 }),
      ]);

      const allEmployees: ApiEmployee[] = [...(firstPage.items ?? [])];
      const totalPages = firstPage.pagination?.totalPages ?? 1;

      for (let page = 2; page <= totalPages; page += 1) {
        const result = await rbacService.listEmployees({
          page,
          limit: 100,
        });

        allEmployees.push(...(result.items ?? []));
      }

      setBranches(branchRecords ?? []);

      const nextMetrics: Record<string, DepartmentMetrics> = {};

      for (const employee of allEmployees) {
        const departmentId = employee.department_id;

        if (!departmentId) continue;

        if (!nextMetrics[departmentId]) {
          nextMetrics[departmentId] = {
            activeEmployees: 0,
            branchIds: [],
          };
        }

        const departmentMetric = nextMetrics[departmentId];

        if (employee.status === "ACTIVE") {
          departmentMetric.activeEmployees += 1;
        }

        if (
          employee.branch_id &&
          !departmentMetric.branchIds.includes(employee.branch_id)
        ) {
          departmentMetric.branchIds.push(employee.branch_id);
        }
      }

      setMetrics(nextMetrics);
    } catch (err) {
      setMetrics({});
      setBranches([]);
      setMetricsError(
        extractApiError(err, "Unable to load employee and branch metrics.")
      );
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  const refreshPageData = useCallback(async () => {
    await Promise.all([
      loadDepartments(),
      loadDepartmentMetrics(),
    ]);
  }, [loadDepartments, loadDepartmentMetrics]);

  useEffect(() => {
    void refreshPageData();
  }, [refreshPageData]);

  const branchMap = useMemo(
    () => new Map(branches.map((branch) => [branch.id, branch])),
    [branches]
  );

  const filteredDepartments = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();

    if (!query) return departments;

    return departments.filter((department) =>
      [
        department.department_code,
        department.department_name,
        department.description,
      ]
        .filter(
          (value): value is string =>
            typeof value === "string" && value.length > 0
        )
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [departments, globalSearch]);

  const getDepartmentMetrics = (departmentId: string) =>
    metrics[departmentId];

  const getDepartmentBranches = (departmentId: string) => {
    const departmentMetric = getDepartmentMetrics(departmentId);

    if (!departmentMetric) return [];

    return departmentMetric.branchIds
      .map((branchId) => branchMap.get(branchId))
      .filter((branch): branch is ApiBranch => Boolean(branch))
      .sort((a, b) => a.branch_name.localeCompare(b.branch_name));
  };

  // Create department using the existing API.
  const handleCreate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!canManage || saving) return;

    const payload: CreateDepartmentPayload = {
      department_code: code.trim(),
      department_name: name.trim(),
      description: description.trim() || null,
    };

    if (!payload.department_code || !payload.department_name) {
      setFormError("Department code and department name are required.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      await rbacService.createDepartment(payload);

      setModalOpen(false);
      setCode("");
      setName("");
      setDescription("");

      await loadDepartments();
    } catch (err) {
      setFormError(
        extractApiError(err, "Unable to create department.")
      );
    } finally {
      setSaving(false);
    }
  };

  // Export actual department records and their verified metrics.
  const exportDepartmentList = async () => {
    if (loading || exporting || departments.length === 0) return;

    setExporting(true);
    setExportError(null);

    try {
      const rows = [
        [
          "Department Code",
          "Department Name",
          "Description",
          "Branches",
          "Active Employees",
          "Created At",
          "Updated At",
        ],
        ...departments.map((department) => {
          const departmentMetric = getDepartmentMetrics(department.id);
          const departmentBranches = getDepartmentBranches(department.id);

          return [
            department.department_code,
            department.department_name,
            department.description,
            metricsLoading || metricsError
              ? ""
              : departmentBranches
                  .map((branch) => branch.branch_name)
                  .join("; "),
            metricsLoading || metricsError
              ? ""
              : departmentMetric?.activeEmployees ?? 0,
            department.created_at ?? "",
            department.updated_at ?? "",
          ];
        }),
      ];

      const csv = rows
        .map((row) => row.map(escapeCsv).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = "sfbms-departments.csv";
      anchor.style.display = "none";

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Unable to export department records."
      );
    } finally {
      setExporting(false);
    }
  };

  const activeEmployeeTotal = Object.values(metrics).reduce(
    (total, item) => total + item.activeEmployees,
    0
  );

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      {/* Page heading */}
      <section className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            <span>HR Administration</span>
            <span>/</span>
            <span className="font-medium text-blue-700">Departments</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Departments
          </h2>

          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
            View department records, employee allocation and branch coverage
            maintained by the Small Finance Bank Management System.
          </p>
        </div>

        <button
          type="button"
          disabled={!canManage}
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          title={
            canManage
              ? "Create a department"
              : "DEPARTMENT_MANAGE permission required"
          }
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          Add Department
          <span aria-hidden="true">→</span>
        </button>
      </section>

      {/* Summary */}
      <section
        aria-label="Department summary"
        className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <KpiCard
          label="Departments"
          value={
            loading ? "—" : departments.length.toLocaleString("en-IN")
          }
          detail="Records returned by department API"
          detailClass="text-blue-700"
        />

        <KpiCard
          label="Active Employees"
          value={
            metricsLoading
              ? "—"
              : metricsError
                ? "Unavailable"
                : activeEmployeeTotal.toLocaleString("en-IN")
          }
          detail={
            metricsError
              ? "Employee metrics could not be retrieved"
              : "Actual ACTIVE employee records"
          }
          detailClass={metricsError ? "text-red-600" : "text-emerald-700"}
        />
      </section>

      {/* Department table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Banking Departments
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Department, branch allocation and active employee records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void exportDepartmentList()}
            disabled={loading || exporting || departments.length === 0}
            aria-busy={exporting}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "↓ Export Departments"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 flex flex-col justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-semibold text-red-800">
                Could not load departments
              </p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => void loadDepartments()}
              className="rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
            >
              Retry
            </button>
          </div>
        )}

        {metricsError && (
          <div
            role="alert"
            className="mx-4 mt-4 flex flex-col justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 sm:flex-row sm:items-center"
          >
            <p className="text-xs text-amber-800">
              Branch coverage and active employee metrics are unavailable:
              {" "}{metricsError}
            </p>

            <button
              type="button"
              onClick={() => void loadDepartmentMetrics()}
              className="shrink-0 text-xs font-semibold text-amber-900 underline"
            >
              Retry metrics
            </button>
          </div>
        )}

        {exportError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span className="font-semibold">Export failed:</span>{" "}
            {exportError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-50">
                {[
                  "CODE",
                  "DEPARTMENT NAME",
                  "DESCRIPTION",
                  "BRANCHES",
                  "ACTIVE EMPLOYEES",
                  "CREATED AT",
                  "UPDATED AT",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="whitespace-nowrap border-b border-slate-200 px-5 py-3 text-[10px] font-bold tracking-[0.08em] text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`loading-${index}`} aria-hidden="true">
                    {Array.from({ length: 7 }).map((__, cell) => (
                      <td key={cell} className="px-5 py-5">
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!loading && !error && filteredDepartments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      No departments found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      There are no matching department records.
                    </p>
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                filteredDepartments.map((department) => {
                  const departmentMetric = getDepartmentMetrics(department.id);
                  const departmentBranches = getDepartmentBranches(department.id);

                  return (
                    <tr
                      key={department.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {department.department_code || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {department.department_name}
                        </p>
                      </td>

                      <td className="max-w-[250px] px-5 py-4 text-sm text-slate-600">
                        <span className="line-clamp-2">
                          {department.description || "—"}
                        </span>
                      </td>

                      <td className="min-w-[190px] px-5 py-4">
                        {metricsLoading ? (
                          <span className="text-xs text-slate-400">
                            Loading...
                          </span>
                        ) : metricsError ? (
                          <span className="text-xs text-slate-400">
                            Unavailable
                          </span>
                        ) : departmentBranches.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            No assigned branches
                          </span>
                        ) : (
                          <div className="flex max-w-[260px] flex-wrap gap-1.5">
                            {departmentBranches.map((branch) => (
                              <span
                                key={branch.id}
                                title={`${branch.branch_name} (${branch.branch_code})`}
                                className="inline-flex rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-800"
                              >
                                {branch.branch_code || branch.branch_name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {metricsLoading ? (
                          <span className="text-xs text-slate-400">
                            Loading...
                          </span>
                        ) : metricsError ? (
                          <span className="text-xs text-slate-400">
                            Unavailable
                          </span>
                        ) : (
                          <span className="text-sm font-bold tabular-nums text-slate-900">
                            {(
                              departmentMetric?.activeEmployees ?? 0
                            ).toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDate(department.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDate(department.updated_at)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3">
          <p className="text-xs text-slate-500" aria-live="polite">
            {loading
              ? "Loading department records..."
              : error
                ? "Department records could not be loaded."
                : `Showing ${filteredDepartments.length} of ${departments.length} departments`}
          </p>

          <p className="text-xs text-slate-400">
            Employee metrics are derived from paginated API records.
          </p>
        </div>
      </section>

      {/* Create department modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-department-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="create-department-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Add Department
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Create a department using the existing SFBMS API.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Department code *
                </span>
                <input
                  required
                  maxLength={30}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="Enter department code"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Department name *
                </span>
                <input
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter department name"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Description
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional department description"
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !canManage}
                  className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Department"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function formatDate(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function KpiCard({
  label,
  value,
  detail,
  detailClass,
}: {
  label: string;
  value: string;
  detail: string;
  detailClass: string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-[26px] font-bold leading-8 tracking-tight tabular-nums text-slate-900">
        {value}
      </p>
      <p className={`mt-1 text-[11px] font-medium ${detailClass}`}>
        {detail}
      </p>
    </article>
  );
}
