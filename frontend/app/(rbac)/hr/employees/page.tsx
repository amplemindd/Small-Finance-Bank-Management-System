"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useHRSearch } from "@/context/HRSearchContext";
import { useAuth } from "@/hooks/useAuth";
import { rbacService } from "@/services/rbacService";
import type {
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  EmployeeStatusValue,
} from "@/types/superAdmin";
import { extractApiError } from "@/utils/superAdminHelpers";

const PAGE_SIZE = 8;

type StatusFilter = "ALL" | EmployeeStatusValue;

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: "All statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "On leave", value: "ON_LEAVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Terminated", value: "TERMINATED" },
];

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getStatusLabel(status: string | null | undefined) {
  if (!status) return "Unavailable";

  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusClasses(status: string | null | undefined) {
  switch (status) {
    case "ACTIVE":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "ON_LEAVE":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "INACTIVE":
    case "TERMINATED":
      return "border-slate-200 bg-slate-100 text-slate-600";
    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

function getEmployeeName(employee: ApiEmployee) {
  return [employee.first_name, employee.last_name]
    .filter(Boolean)
    .join(" ")
    .trim() || "Name unavailable";
}

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function exportEmployeesCsv(employees: ApiEmployee[]) {
  const headers = [
    "Employee Code",
    "First Name",
    "Last Name",
    "Email",
    "Designation",
    "Branch",
    "Department",
    "Joining Date",
    "Status",
  ];

  const rows = employees.map((employee) => [
    employee.employee_code,
    employee.first_name,
    employee.last_name,
    employee.users?.email,
    employee.designation,
    employee.branches?.branch_name,
    employee.departments?.department_name,
    employee.joining_date,
    employee.status,
  ]);

  const csv = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `sfbms-employees-page-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function EmployeeAvatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <div
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xs font-bold text-blue-700"
    >
      {initials || "—"}
    </div>
  );
}

export default function HREmployeesPage() {
  const globalSearch = useHRSearch();
  const { hasPermission } = useAuth();

  const canManageEmployees = hasPermission("EMPLOYEE_MANAGE");

  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);

  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [branchFilter, setBranchFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadataWarning, setMetadataWarning] = useState<string | null>(null);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await rbacService.listEmployees({
        search: globalSearch.trim() || undefined,
        branch_id: branchFilter !== "ALL" ? branchFilter : undefined,
        department_id:
          departmentFilter !== "ALL" ? departmentFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        page: currentPage,
        limit: PAGE_SIZE,
      });

      setEmployees(response.items ?? []);
      setTotalRecords(response.pagination?.total ?? 0);
      setTotalPages(response.pagination?.totalPages ?? 0);
    } catch (err) {
      setEmployees([]);
      setTotalRecords(0);
      setTotalPages(0);
      setError(extractApiError(err, "Unable to load employee records."));
    } finally {
      setLoading(false);
    }
  }, [
    globalSearch,
    branchFilter,
    departmentFilter,
    statusFilter,
    currentPage,
  ]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const response = await rbacService.listEmployees({
          search: globalSearch.trim() || undefined,
          branch_id: branchFilter !== "ALL" ? branchFilter : undefined,
          department_id:
            departmentFilter !== "ALL" ? departmentFilter : undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          page: currentPage,
          limit: PAGE_SIZE,
        });

        if (!active) return;

        setEmployees(response.items ?? []);
        setTotalRecords(response.pagination?.total ?? 0);
        setTotalPages(response.pagination?.totalPages ?? 0);
        setError(null);
      } catch (err) {
        if (!active) return;

        setEmployees([]);
        setTotalRecords(0);
        setTotalPages(0);
        setError(extractApiError(err, "Unable to load employee records."));
      } finally {
        if (active) setLoading(false);
      }
    };

    setLoading(true);
    void load();

    return () => {
      active = false;
    };
  }, [
    globalSearch,
    branchFilter,
    departmentFilter,
    statusFilter,
    currentPage,
  ]);

  useEffect(() => {
    let active = true;

    const loadFilters = async () => {
      const [branchResult, departmentResult] = await Promise.allSettled([
        rbacService.listBranches(),
        rbacService.listDepartments(),
      ]);

      if (!active) return;

      const warnings: string[] = [];

      if (branchResult.status === "fulfilled") {
        setBranches(branchResult.value ?? []);
      } else {
        setBranches([]);
        warnings.push("Branch filter data could not be loaded.");
      }

      if (departmentResult.status === "fulfilled") {
        setDepartments(departmentResult.value ?? []);
      } else {
        setDepartments([]);
        warnings.push("Department filter data could not be loaded.");
      }

      setMetadataWarning(warnings.length ? warnings.join(" ") : null);
    };

    void loadFilters();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [globalSearch, branchFilter, departmentFilter, statusFilter]);

  const startRecord =
    totalRecords === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;

  const endRecord = Math.min(currentPage * PAGE_SIZE, totalRecords);

  const handleResetFilters = () => {
    setBranchFilter("ALL");
    setDepartmentFilter("ALL");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };

  const handleExport = () => {
    if (employees.length > 0) {
      exportEmployeesCsv(employees);
    }
  };

  const handleRetry = () => {
    void loadEmployees();
  };

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      {/* Page heading */}
      <section className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>HR Administration</span>
            <span aria-hidden="true">/</span>
            <span className="text-blue-700">Employees</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Employee Directory
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and search employee records available to your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={loading || employees.length === 0}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M4 17v3h16v-3" />
            </svg>
            Export current page
          </button>

          <button
            type="button"
            disabled
            title={
              canManageEmployees
                ? "Employee creation requires selecting an existing user account. HR Admin does not currently have USER_VIEW access."
                : "Your account does not have EMPLOYEE_MANAGE permission."
            }
            className="inline-flex h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white opacity-50"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Add Employee
          </button>
        </div>
      </section>

      {/* API-backed summary */}
      <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Total matching employees
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {loading ? "—" : totalRecords.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Based on the current API filters
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Records on this page
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {loading ? "—" : employees.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Maximum {PAGE_SIZE} records per page
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Available pages
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {loading ? "—" : totalPages.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Returned by employee API pagination
          </p>
        </div>
      </section>

      {/* Filters */}
      <section
        aria-label="Employee filters"
        className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M4 5h16M7 12h10m-7 7h4" />
            </svg>
            <h2 className="text-sm font-semibold text-slate-800">
              Filter employees
            </h2>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Branch
            </span>
            <select
              value={branchFilter}
              onChange={(event) => setBranchFilter(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">All available branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.branch_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Department
            </span>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">All available departments</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.department_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Employment status
            </span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {globalSearch.trim() && (
          <p className="mt-3 text-xs text-slate-500">
            Search applied:{" "}
            <span className="font-semibold text-slate-700">
              {globalSearch.trim()}
            </span>
          </p>
        )}
      </section>

      {metadataWarning && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {metadataWarning} Employee records can still be viewed.
        </div>
      )}

      {/* Employee table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Employee records
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Employee information returned by the SFBMS API
            </p>
          </div>

          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
            {loading ? "Loading records" : `${employees.length} on this page`}
          </span>
        </div>

        {error && (
          <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-red-800">
                  Unable to load employees
                </p>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-red-300 bg-white px-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-50">
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Employee
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Employee ID
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Branch
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Designation
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Department
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Joining date
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500"
                >
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading &&
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`loading-${index}`} aria-hidden="true">
                    {Array.from({ length: 7 }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-5">
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!loading && !error && employees.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      >
                        <circle cx="10.5" cy="10.5" r="6.5" />
                        <path d="m16 16 4 4M8 10.5h5" />
                      </svg>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      No employee records found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try changing your search or filter criteria.
                    </p>
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                employees.map((employee) => {
                  const name = getEmployeeName(employee);

                  return (
                    <tr
                      key={employee.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-[220px] items-center gap-3">
                          <EmployeeAvatar name={name} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {employee.users?.email || "Email unavailable"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {employee.employee_code || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {employee.branches?.branch_name || "Unavailable"}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {employee.branches?.branch_code || ""}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span className="text-sm text-slate-700">
                          {employee.designation || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="text-sm text-slate-700">
                          {employee.departments?.department_name || "—"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                        {formatDate(employee.joining_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusClasses(
                            employee.status
                          )}`}
                        >
                          {getStatusLabel(employee.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-slate-500" aria-live="polite">
            {loading
              ? "Loading employee records..."
              : totalRecords === 0
                ? "No records to display"
                : `Showing ${startRecord}–${endRecord} of ${totalRecords.toLocaleString(
                    "en-IN"
                  )} employees`}
          </p>

          <nav
            aria-label="Employee table pagination"
            className="flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={loading || currentPage <= 1}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Previous
            </button>

            <span className="min-w-[92px] px-2 text-center text-xs font-semibold tabular-nums text-slate-700">
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) =>
                  Math.min(Math.max(totalPages, 1), page + 1)
                )
              }
              disabled={loading || currentPage >= totalPages}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Next
            </button>
          </nav>
        </div>
      </section>
    </div>
  );
}