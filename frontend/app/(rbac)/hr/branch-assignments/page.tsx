
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

import { useHRSearch } from "@/context/HRSearchContext";
import { useAuth } from "@/hooks/useAuth";
import { rbacService } from "@/services/rbacService";
import type {
  ApiBranch,
  ApiEmployee,
} from "@/types/superAdmin";

function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
}

function employeeFullName(employee: ApiEmployee): string {
  return `${employee.first_name} ${employee.last_name}`.trim();
}

function employeeInitials(employee: ApiEmployee): string {
  return `${employee.first_name?.[0] ?? ""}${employee.last_name?.[0] ?? ""}`.toUpperCase();
}

function statusClasses(status: ApiEmployee["status"]): string {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    case "ON_LEAVE":
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
    case "INACTIVE":
      return "bg-slate-100 text-slate-600 ring-slate-500/20";
    case "TERMINATED":
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-500/20";
  }
}

function formatStatus(status: ApiEmployee["status"]): string {
  if (!status) return "Unknown";

  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getEmployeeBranch(
  employee: ApiEmployee,
  branchMap: Map<string, ApiBranch>,
): ApiBranch | undefined {
  if (employee.branches?.id) {
    return branchMap.get(employee.branches.id) ?? {
      id: employee.branches.id,
      branch_code: employee.branches.branch_code,
      branch_name: employee.branches.branch_name,
      city: employee.branches.city,
      ifsc: null,
      address: "",
      state: "",
      pincode: "",
      phone: null,
      email: null,
      status: "UNKNOWN",
    };
  }

  return branchMap.get(employee.branch_id);
}

export default function BranchAssignmentsPage() {
  const { hasPermission } = useAuth();
  const searchQuery = useHRSearch();

  const canViewEmployees = hasPermission("EMPLOYEE_VIEW");
  const canViewBranches = hasPermission("BRANCH_VIEW");
  const canManageEmployees = hasPermission("EMPLOYEE_MANAGE");

  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);

  const [loading, setLoading] = useState(true);
  const [branchLoading, setBranchLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [branchError, setBranchError] = useState("");

  const [selectedEmployee, setSelectedEmployee] =
    useState<ApiEmployee | null>(null);
  const [targetBranchId, setTargetBranchId] = useState("");

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const branchMap = useMemo(
    () => new Map(branches.map((branch) => [branch.id, branch])),
    [branches],
  );

  const activeBranches = useMemo(
    () => branches.filter((branch) => branch.status === "ACTIVE"),
    [branches],
  );

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return employees;

    return employees.filter((employee) => {
      const branch = getEmployeeBranch(employee, branchMap);

      const searchableValues = [
        employee.employee_code,
        employee.first_name,
        employee.last_name,
        employee.designation,
        employee.departments?.department_name,
        branch?.branch_name,
        branch?.branch_code,
        branch?.city,
        employee.status,
      ];

      return searchableValues.some((value) =>
        String(value ?? "").toLowerCase().includes(query),
      );
    });
  }, [employees, searchQuery, branchMap]);

  const loadEmployees = useCallback(async () => {
    if (!canViewEmployees) {
      setEmployees([]);
      setLoading(false);
      return;
    }

    setError("");

    try {
      // Use the service's default request. Do not assume undocumented
      // server-side filters or pagination query behavior.
      const response = await rbacService.listEmployees();
      setEmployees(Array.isArray(response?.items) ? response.items : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canViewEmployees]);

  const loadBranches = useCallback(async () => {
    if (!canViewBranches) {
      setBranches([]);
      return;
    }

    setBranchLoading(true);
    setBranchError("");

    try {
      const response = await rbacService.listBranches();
      setBranches(Array.isArray(response) ? response : []);
    } catch (err) {
      setBranchError(getErrorMessage(err));
    } finally {
      setBranchLoading(false);
    }
  }, [canViewBranches]);

  const refreshData = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadEmployees(), loadBranches()]);
    setRefreshing(false);
  }, [loadEmployees, loadBranches]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  const openAssignment = (employee: ApiEmployee) => {
    setSelectedEmployee(employee);
    setTargetBranchId(employee.branch_id);
    setActionError("");
    setActionSuccess("");
  };

  const closeAssignment = () => {
    if (saving) return;

    setSelectedEmployee(null);
    setTargetBranchId("");
    setActionError("");
  };

  const saveAssignment = async () => {
    if (!selectedEmployee || !canManageEmployees) return;

    if (!canViewBranches) {
      setActionError(
        "Branch viewing permission is required to select a destination branch.",
      );
      return;
    }

    if (!targetBranchId) {
      setActionError("Select a destination branch.");
      return;
    }

    if (targetBranchId === selectedEmployee.branch_id) {
      setActionError("The selected branch is already the employee's primary branch.");
      return;
    }

    const destination = branches.find(
      (branch) => branch.id === targetBranchId,
    );

    if (!destination || destination.status !== "ACTIVE") {
      setActionError("Select a valid active destination branch.");
      return;
    }

    setSaving(true);
    setActionError("");
    setActionSuccess("");

    try {
      await rbacService.updateEmployee(selectedEmployee.id, {
        branch_id: targetBranchId,
      });

      setActionSuccess(
        `Primary branch updated to ${destination.branch_name}.`,
      );

      await loadEmployees();

      setSelectedEmployee(null);
      setTargetBranchId("");
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!canViewEmployees) {
    return (
      <main className="min-h-full bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-amber-200 bg-white p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                Employee access required
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Your account does not have the EMPLOYEE_VIEW permission
                required to view employee records.
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Page heading */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>Human Resources</span>
              <span>/</span>
              <span className="text-blue-700">Branch Assignments</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Branch Assignments
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View employee primary branch assignments and manage permitted
              branch changes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshData()}
            disabled={refreshing || loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </section>

        {/* Permission-safe summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Employees returned by API
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                  {loading ? "—" : employees.length}
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 p-3">
                <Users className="h-5 w-5 text-blue-700" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Branches returned by API
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                  {branchLoading ? "—" : canViewBranches ? branches.length : "—"}
                </p>
              </div>
              <div className="rounded-lg bg-indigo-50 p-3">
                <Building2 className="h-5 w-5 text-indigo-700" />
              </div>
            </div>
            {!canViewBranches && (
              <p className="mt-2 text-xs text-slate-500">
                BRANCH_VIEW permission required.
              </p>
            )}
          </div>
        </section>

        {/* Feedback */}
        {actionSuccess && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{actionSuccess}</p>
          </div>
        )}

        {error && (
          <div className="flex items-start justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
            <div className="flex items-start gap-2 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadEmployees()}
              className="shrink-0 text-sm font-semibold text-rose-800 underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {branchError && (
          <div className="flex items-start justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <div className="flex items-start gap-2 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Branch records could not be loaded. Employee records remain
                available, but branch reassignment is unavailable.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadBranches()}
              className="shrink-0 text-sm font-semibold text-amber-800 underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {/* Employee assignments */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Employee primary branch assignments
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Employee and branch information returned by the existing APIs.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                readOnly
                placeholder="Search using the top search bar"
                aria-label="Global employee search"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-600 outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              Loading employee records...
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <div className="rounded-full bg-slate-100 p-3">
                <Users className="h-6 w-6 text-slate-400" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {employees.length === 0
                  ? "No employee records returned"
                  : "No matching employees"}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                {employees.length === 0
                  ? "The employee API did not return any records."
                  : "Try another search term using the HR top search bar."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">Employee</th>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Designation</th>
                      <th className="px-5 py-3">Primary branch</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredEmployees.map((employee) => {
                      const branch = getEmployeeBranch(employee, branchMap);

                      return (
                        <tr
                          key={employee.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                                {employeeInitials(employee)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {employeeFullName(employee)}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {employee.employee_code || "Employee code unavailable"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-700">
                            {employee.departments?.department_name || "—"}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-700">
                            {employee.designation || "—"}
                          </td>

                          <td className="px-5 py-4">
                            {branch ? (
                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  {branch.branch_name}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {branch.branch_code}
                                  {branch.city ? ` · ${branch.city}` : ""}
                                </p>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400">
                                Branch details unavailable
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClasses(employee.status)}`}
                            >
                              {formatStatus(employee.status)}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            {canManageEmployees && canViewBranches ? (
                              <button
                                type="button"
                                onClick={() => openAssignment(employee)}
                                disabled={activeBranches.length === 0}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                                Change branch
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {canManageEmployees
                                  ? "Branch access required"
                                  : "View only"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Showing {filteredEmployees.length} of {employees.length} employee
                  records returned by the API
                </span>
                <span>
                  Search filters the records currently loaded in this page.
                </span>
              </div>
            </>
          )}
        </section>

        {/* Branch directory */}
        {canViewBranches && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Branch directory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Branch records returned by the branches API.
              </p>
            </div>

            {branchLoading ? (
              <div className="flex min-h-28 items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                Loading branches...
              </div>
            ) : branches.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                No branch records returned.
              </div>
            ) : (
              <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-3">
                {branches.map((branch) => (
                  <div key={branch.id} className="flex items-start gap-3 p-5">
                    <div className="rounded-lg bg-slate-100 p-2.5">
                      <Building2 className="h-4 w-4 text-slate-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {branch.branch_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {branch.branch_code} · {branch.city}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          branch.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {branch.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Primary branch reassignment dialog */}
      {selectedEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAssignment();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-assignment-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2
                  id="branch-assignment-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Change primary branch
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update the employee&apos;s primary branch assignment.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAssignment}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Employee
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {employeeFullName(selectedEmployee)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedEmployee.employee_code || "Employee code unavailable"}
                  {" · "}
                  {selectedEmployee.designation}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Destination branch
                </label>

                <div className="relative">
                  <select
                    value={targetBranchId}
                    onChange={(event) => setTargetBranchId(event.target.value)}
                    disabled={saving || branchLoading}
                    className="h-11 w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                  >
                    <option value="">Select an active branch</option>
                    {activeBranches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.branch_name} ({branch.branch_code}) — {branch.city}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>

                {activeBranches.length === 0 && !branchLoading && (
                  <p className="mt-2 text-xs text-amber-700">
                    No active destination branches are available in the branch
                    records returned by the API.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
                <p className="text-xs leading-5 text-blue-800">
                  Saving updates the employee&apos;s primary <code>branch_id</code>
                  using the existing employee update API. This does not create
                  a transfer request, approval, relief assignment, or branch
                  assignment history.
                </p>
              </div>

              {actionError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{actionError}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeAssignment}
                disabled={saving}
                className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveAssignment()}
                disabled={
                  saving ||
                  !targetBranchId ||
                  targetBranchId === selectedEmployee.branch_id ||
                  activeBranches.length === 0
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Save branch assignment"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
