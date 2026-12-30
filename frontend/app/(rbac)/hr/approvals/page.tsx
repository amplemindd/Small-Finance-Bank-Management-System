
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { HRAdminGuard } from "@/components/rbac/hr/HRAdminGuard";
import { useHRSearch } from "@/context/HRSearchContext";
import { rbacService } from "@/services/rbacService";

import type {
  ApiApprovalRequest,
  ApprovalStatusValue,
} from "@/types/superAdmin";

import { extractApiError } from "@/utils/superAdminHelpers";

type QueueStatus = "PENDING" | "APPROVED" | "REJECTED";
type Decision = "APPROVE" | "REJECT";

const PAGE_SIZE = 20;

const STATUS_TABS: {
  label: string;
  value: QueueStatus;
}[] = [
  { label: "All Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

function formatLabel(value: string | null | undefined) {
  if (!value) return "Unavailable";

  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getRequester(request: ApiApprovalRequest) {
  return (
    request.users_approval_requests_requested_byTousers?.username ||
    request.users_approval_requests_requested_byTousers?.email ||
    "Requester unavailable"
  );
}

function getReviewer(request: ApiApprovalRequest) {
  return (
    request.users_approval_requests_approved_byTousers?.username ||
    request.users_approval_requests_approved_byTousers?.email ||
    "Unavailable"
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  return extractApiError(error, fallback);
}

function getStatusClasses(status: string) {
  switch (status) {
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "APPROVED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "REJECTED":
      return "border-rose-200 bg-rose-50 text-rose-700";

    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

function ApprovalStatusBadge({
  status,
}: {
  status: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${getStatusClasses(
        status
      )}`}
    >
      {formatLabel(status)}
    </span>
  );
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <div className="mt-1 break-words text-sm font-medium text-slate-800">
        {value}
      </div>
    </div>
  );
}

function getRequestReason(request: ApiApprovalRequest) {
  const reason = request.request_data?.reason;

  return typeof reason === "string" && reason.trim()
    ? reason
    : null;
}

function getRequestStatus(request: ApiApprovalRequest) {
  const value = request.request_data?.status;

  return typeof value === "string" && value.trim()
    ? value
    : null;
}

function ApprovalQueueContent() {
  const globalSearch = useHRSearch();

  const [status, setStatus] = useState<QueueStatus>("PENDING");

  const [requests, setRequests] = useState<ApiApprovalRequest[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [effectiveLimit, setEffectiveLimit] = useState(PAGE_SIZE);
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [detailRequest, setDetailRequest] =
    useState<ApiApprovalRequest | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<{
    request: ApiApprovalRequest;
    decision: Decision;
  } | null>(null);

  const [decisionReason, setDecisionReason] = useState("");
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResult, setBulkResult] = useState<string | null>(null);

  // REAL API:
  // GET /approvals?status=...&page=...&limit=...
  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    setBulkResult(null);

    try {
      const response = await rbacService.listApprovals({
        status: status as ApprovalStatusValue,
        page: currentPage,
        limit: PAGE_SIZE,
      });

      setRequests(response.items ?? []);

      // Always use pagination values returned by the backend.
      setTotalRecords(response.pagination?.total ?? 0);
      setTotalPages(response.pagination?.totalPages ?? 0);
      setEffectiveLimit(response.pagination?.limit ?? PAGE_SIZE);

      setSelectedIds([]);
    } catch (err) {
      setRequests([]);
      setTotalRecords(0);
      setTotalPages(0);
      setSelectedIds([]);

      setError(
        getErrorMessage(err, "Unable to load approval requests.")
      );
    } finally {
      setLoading(false);
    }
  }, [status, currentPage]);

  useEffect(() => {
    void loadApprovals();
  }, [loadApprovals]);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [status]);

  const filteredRequests = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();

    if (!query) return requests;

    return requests.filter((request) => {
      const values = [
        request.id,
        request.entity_type,
        request.entity_id,
        request.action,
        request.status,
        getRequester(request),
        getRequestReason(request),
        getRequestStatus(request),
      ];

      return values.some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );
    });
  }, [requests, globalSearch]);

  const selectedOnPage = filteredRequests.filter((request) =>
    selectedIds.includes(request.id)
  );

  const allVisibleSelected =
    filteredRequests.length > 0 &&
    filteredRequests.every((request) =>
      selectedIds.includes(request.id)
    );

  const startRecord =
    totalRecords === 0
      ? 0
      : (currentPage - 1) * effectiveLimit + 1;

  const endRecord = Math.min(
    currentPage * effectiveLimit,
    totalRecords
  );

  function toggleSelection(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    );
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter(
          (id) =>
            !filteredRequests.some((request) => request.id === id)
        )
      );

      return;
    }

    setSelectedIds((current) => [
      ...new Set([
        ...current,
        ...filteredRequests.map((request) => request.id),
      ]),
    ]);
  }

  // REAL API:
  // GET /approvals/:id
  async function openDetails(request: ApiApprovalRequest) {
    setDetailRequest(null);
    setDetailError(null);
    setDetailLoading(true);

    try {
      const detail = await rbacService.getApprovalById(request.id);
      setDetailRequest(detail);
    } catch (err) {
      setDetailError(
        getErrorMessage(
          err,
          "Unable to load approval request details."
        )
      );
    } finally {
      setDetailLoading(false);
    }
  }

  function openDecision(
    request: ApiApprovalRequest,
    decision: Decision
  ) {
    setDecisionTarget({ request, decision });
    setDecisionReason("");
    setDecisionError(null);
  }

  // REAL API:
  // POST /approvals/:id/approve
  // POST /approvals/:id/reject
  async function submitDecision() {
    if (!decisionTarget) return;

    const reason = decisionReason.trim();

    if (
      decisionTarget.decision === "REJECT" &&
      (reason.length < 3 || reason.length > 500)
    ) {
      setDecisionError(
        "Rejection remarks must contain between 3 and 500 characters."
      );
      return;
    }

    if (
      decisionTarget.decision === "APPROVE" &&
      reason.length > 500
    ) {
      setDecisionError("Remarks cannot exceed 500 characters.");
      return;
    }

    setDecisionLoading(true);
    setDecisionError(null);

    try {
      if (decisionTarget.decision === "APPROVE") {
        await rbacService.approveRequest(
          decisionTarget.request.id,
          reason || undefined
        );
      } else {
        await rbacService.rejectRequest(
          decisionTarget.request.id,
          reason
        );
      }

      setDecisionTarget(null);
      setDecisionReason("");

      setSelectedIds((current) =>
        current.filter(
          (id) => id !== decisionTarget.request.id
        )
      );

      await loadApprovals();
    } catch (err) {
      setDecisionError(
        getErrorMessage(
          err,
          "The approval decision could not be completed."
        )
      );
    } finally {
      setDecisionLoading(false);
    }
  }

  // There is NO bulk endpoint.
  // This operation calls the existing individual approve endpoint
  // once per selected pending request. It is not an atomic operation.
  async function bulkApprove() {
    const targets = requests.filter(
      (request) =>
        selectedIds.includes(request.id) &&
        request.status === "PENDING"
    );

    if (targets.length === 0) return;

    setBulkLoading(true);
    setBulkResult(null);

    let succeeded = 0;
    const failures: string[] = [];

    for (const request of targets) {
      try {
        await rbacService.approveRequest(request.id);
        succeeded += 1;
      } catch (err) {
        failures.push(
          `${request.id}: ${getErrorMessage(
            err,
            "Approval failed."
          )}`
        );
      }
    }

    setSelectedIds([]);

    await loadApprovals();

    const summary =
      `${succeeded} of ${targets.length} requests approved.`;

    setBulkResult(
      failures.length > 0
        ? `${summary} ${failures.length} failed: ${failures.join(" | ")}`
        : summary
    );

    setBulkLoading(false);
  }

  function changeStatus(nextStatus: QueueStatus) {
    if (nextStatus === status) return;

    setCurrentPage(1);
    setSelectedIds([]);
    setStatus(nextStatus);
  }

  const historyActive = status !== "PENDING";

  return (
    <div className="min-h-full bg-[#F4F7FB]">
      <div className="mx-auto w-full max-w-[1600px] space-y-5">

        {/* HEADER */}
        <section className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>HR Administration</span>
              <span>/</span>
              <span className="text-blue-700">Approvals</span>
            </div>

            <h1 className="text-[25px] font-bold tracking-tight text-[#17243B]">
              HR Approvals Queue
            </h1>

            <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-500">
              Review and action approval requests returned by the
              Small Finance Bank Management System.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {/* Approval history is backed by APPROVED/REJECTED
                status queries on the existing GET /approvals endpoint. */}
            <button
              type="button"
              onClick={() =>
                changeStatus(
                  historyActive ? "PENDING" : "APPROVED"
                )
              }
              disabled={loading || bulkLoading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
                <path d="M3 3v5h5" />
                <path d="M12 7v5l3 2" />
              </svg>

              {historyActive ? "Back to Pending" : "Approval History"}
            </button>

            {/* No bulk endpoint exists. This button invokes
                individual approve calls sequentially. */}
            {status === "PENDING" && (
              <button
                type="button"
                onClick={() => void bulkApprove()}
                disabled={
                  loading ||
                  bulkLoading ||
                  selectedOnPage.length === 0
                }
                title={
                  selectedOnPage.length === 0
                    ? "Select pending requests first"
                    : "Approves each selected request separately"
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {bulkLoading
                  ? "Processing..."
                  : `Bulk Approve Selected (${selectedOnPage.length})`}
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </section>

        {/* FILTER TABS */}
        <section className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-2.5 sm:flex-row sm:items-center">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Approval status filters"
          >
            {STATUS_TABS.map((tab) => {
              const active = status === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => changeStatus(tab.value)}
                  className={`inline-flex h-9 items-center rounded-lg border px-4 text-xs font-semibold transition ${
                    active
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-transparent bg-white text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {loading ? "…" : totalRecords}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 px-2">
            <span className="text-xs text-slate-400">
              {loading
                ? "Loading records..."
                : `${totalRecords} records`}
            </span>

            <button
              type="button"
              onClick={() => void loadApprovals()}
              disabled={loading || bulkLoading}
              aria-label="Refresh approval queue"
              title="Refresh"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-blue-700 disabled:opacity-40"
            >
              <svg
                viewBox="0 0 24 24"
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 7v5h-5" />
                <path d="M4 17v-5h5" />
                <path d="M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2" />
              </svg>
            </button>
          </div>
        </section>

        {/* API RESULT / BULK RESULT */}
        {bulkResult && (
          <div
            role="status"
            className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
          >
            {bulkResult}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-white p-5"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5M12 16.5h.01" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">
                  Unable to load approval requests
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => void loadApprovals()}
                  className="mt-3 text-xs font-bold text-blue-700 hover:text-blue-900"
                >
                  Try again →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* QUEUE PANEL */}
        <section className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">

          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-[#17243B]">
                {formatLabel(status)} Requests
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Review actual approval records and their submitted details.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {status === "PENDING" && (
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                  Awaiting review
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 p-4 sm:p-5">

            {/* LOADING */}
            {loading &&
              Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`loading-${index}`}
                  className="animate-pulse rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="h-4 w-48 rounded bg-slate-200" />
                      <div className="h-3 w-3/4 rounded bg-slate-100" />
                      <div className="h-3 w-1/2 rounded bg-slate-100" />
                    </div>

                    <div className="flex gap-2">
                      <div className="h-9 w-20 rounded-lg bg-slate-100" />
                      <div className="h-9 w-20 rounded-lg bg-slate-200" />
                    </div>
                  </div>
                </div>
              ))}

            {/* EMPTY STATE */}
            {!loading && !error && filteredRequests.length === 0 && (
              <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-7 w-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8 4h8l3 3v13H5V4h3Z" />
                    <path d="M9 12h6M9 16h6M14 4v4h5" />
                  </svg>
                </div>

                <h3 className="mt-4 text-sm font-bold text-slate-800">
                  No {formatLabel(status).toLowerCase()} requests found
                </h3>

                <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">
                  {globalSearch.trim()
                    ? "No records on the current page match your search."
                    : "The approvals API returned no records for this status."}
                </p>
              </div>
            )}

            {/* APPROVAL CARDS */}
            {!loading &&
              !error &&
              filteredRequests.map((request) => {
                const reason = getRequestReason(request);
                const requestedStatus = getRequestStatus(request);

                return (
                  <article
                    key={request.id}
                    className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-200 hover:bg-slate-50/40 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                      {/* LEFT SUMMARY */}
                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">
                          {status === "PENDING" && (
                            <input
                              type="checkbox"
                              aria-label={`Select request ${request.id}`}
                              checked={selectedIds.includes(request.id)}
                              onChange={() =>
                                toggleSelection(request.id)
                              }
                              disabled={bulkLoading}
                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                            />
                          )}

                          <span className="font-mono text-xs font-bold text-[#17243B]">
                            {request.id}
                          </span>

                          <span className="text-slate-300">·</span>

                          <span className="text-sm font-semibold text-slate-800">
                            {formatLabel(request.entity_type)}
                          </span>

                          <span className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-blue-700">
                            {formatLabel(request.action)}
                          </span>

                          <ApprovalStatusBadge status={request.status} />
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <p className="break-words text-sm font-medium leading-5 text-slate-700">
                            <span className="text-slate-500">
                              Requested by:
                            </span>{" "}
                            {getRequester(request)}
                          </p>

                          <p className="break-words text-xs leading-5 text-slate-500">
                            <span className="font-medium text-slate-600">
                              Entity ID:
                            </span>{" "}
                            <span className="font-mono">
                              {request.entity_id}
                            </span>
                          </p>

                          {reason && (
                            <p className="break-words text-xs leading-5 text-slate-600">
                              <span className="font-semibold text-slate-700">
                                Reason:
                              </span>{" "}
                              {reason}
                            </p>
                          )}

                          {requestedStatus && (
                            <p className="text-xs leading-5 text-slate-600">
                              <span className="font-semibold text-slate-700">
                                Requested status:
                              </span>{" "}
                              {formatLabel(requestedStatus)}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                          <span>
                            Requested: {formatDate(request.requested_at)}
                          </span>

                          {request.decided_at && (
                            <span>
                              Decided: {formatDate(request.decided_at)}
                            </span>
                          )}

                          {request.approved_by && (
                            <span>
                              Reviewer: {getReviewer(request)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* RIGHT ACTIONS */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:border-0 lg:pt-0">

                        <button
                          type="button"
                          onClick={() => void openDetails(request)}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:text-blue-700"
                        >
                          Details
                        </button>

                        {status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                openDecision(request, "REJECT")
                              }
                              disabled={bulkLoading}
                              className="inline-flex h-9 items-center justify-center rounded-lg border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-40"
                            >
                              Reject
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openDecision(request, "APPROVE")
                              }
                              disabled={bulkLoading}
                              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
                            >
                              Approve
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>

          {/* SELECT ALL */}
          {!loading &&
            !error &&
            status === "PENDING" &&
            filteredRequests.length > 0 && (
              <div className="border-t border-slate-100 px-5 py-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-500">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    disabled={bulkLoading}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                  />
                  Select all visible requests
                </label>
              </div>
            )}

          {/* PAGINATION */}
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500" aria-live="polite">
              {loading
                ? "Loading approval requests..."
                : totalRecords === 0
                  ? "No records to display"
                  : `Showing ${startRecord}–${endRecord} of ${totalRecords.toLocaleString(
                      "en-IN"
                    )} requests`}

              {!loading && globalSearch.trim()
                ? ` · ${filteredRequests.length} matches on this page`
                : ""}
            </p>

            <nav
              aria-label="Approval queue pagination"
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={loading || currentPage <= 1}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="min-w-[95px] text-center text-xs font-semibold tabular-nums text-slate-600">
                Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(Math.max(totalPages, 1), page + 1)
                  )
                }
                disabled={
                  loading ||
                  totalPages === 0 ||
                  currentPage >= totalPages
                }
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          </div>
        </section>
      </div>

      {/* DETAILS DIALOG */}
      {(detailLoading || detailError || detailRequest) && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDetailRequest(null);
              setDetailError(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="approval-detail-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2
                  id="approval-detail-title"
                  className="text-base font-bold text-slate-900"
                >
                  Approval request details
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Details retrieved from the approval detail endpoint.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDetailRequest(null);
                  setDetailError(null);
                }}
                aria-label="Close details"
                className="rounded-lg px-3 py-2 text-lg text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-5">
              {detailLoading && (
                <p className="text-sm text-slate-500">
                  Loading request details...
                </p>
              )}

              {detailError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                >
                  {detailError}
                </p>
              )}

              {detailRequest && (
                <>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <DetailField
                      label="Request ID"
                      value={detailRequest.id}
                    />

                    <DetailField
                      label="Status"
                      value={
                        <ApprovalStatusBadge
                          status={detailRequest.status}
                        />
                      }
                    />

                    <DetailField
                      label="Entity type"
                      value={formatLabel(detailRequest.entity_type)}
                    />

                    <DetailField
                      label="Entity ID"
                      value={detailRequest.entity_id}
                    />

                    <DetailField
                      label="Action"
                      value={formatLabel(detailRequest.action)}
                    />

                    <DetailField
                      label="Requested by"
                      value={getRequester(detailRequest)}
                    />

                    <DetailField
                      label="Requested at"
                      value={formatDate(detailRequest.requested_at)}
                    />

                    <DetailField
                      label="Decided at"
                      value={formatDate(detailRequest.decided_at)}
                    />

                    <DetailField
                      label="Reviewed by"
                      value={getReviewer(detailRequest)}
                    />

                    <DetailField
                      label="Decision remarks"
                      value={
                        detailRequest.decision_reason || "Unavailable"
                      }
                    />
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                      Request data
                    </h3>

                    <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-700">
                      {JSON.stringify(
                        detailRequest.request_data ?? {},
                        null,
                        2
                      )}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* APPROVE / REJECT DIALOG */}
      {decisionTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="approval-decision-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 px-5 py-4">
              <h2
                id="approval-decision-title"
                className="text-base font-bold text-slate-900"
              >
                {decisionTarget.decision === "APPROVE"
                  ? "Approve request"
                  : "Reject request"}
              </h2>

              <p className="mt-1 font-mono text-xs text-slate-500">
                {decisionTarget.request.id}
              </p>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm leading-6 text-slate-600">
                {decisionTarget.decision === "APPROVE"
                  ? "Confirm that you want to approve this pending request."
                  : "Provide a reason before rejecting this request."}
              </p>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Decision remarks{" "}
                  {decisionTarget.decision === "REJECT"
                    ? "(required)"
                    : "(optional)"}
                </span>

                <textarea
                  value={decisionReason}
                  onChange={(event) =>
                    setDecisionReason(event.target.value)
                  }
                  maxLength={500}
                  rows={4}
                  placeholder={
                    decisionTarget.decision === "REJECT"
                      ? "Enter rejection reason (3–500 characters)"
                      : "Add an optional decision remark"
                  }
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <span className="mt-1 block text-right text-[11px] text-slate-400">
                  {decisionReason.trim().length}/500
                </span>
              </label>

              {decisionError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  {decisionError}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-2 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setDecisionTarget(null)}
                  disabled={decisionLoading}
                  className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => void submitDecision()}
                  disabled={decisionLoading}
                  className={`h-10 rounded-lg px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                    decisionTarget.decision === "APPROVE"
                      ? "bg-blue-700 hover:bg-blue-800"
                      : "bg-rose-700 hover:bg-rose-800"
                  }`}
                >
                  {decisionLoading
                    ? "Submitting..."
                    : decisionTarget.decision === "APPROVE"
                      ? "Confirm approval"
                      : "Confirm rejection"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function HRApprovalsPage() {
  return (
    <HRAdminGuard>
      <ApprovalQueueContent />
    </HRAdminGuard>
  );
}
