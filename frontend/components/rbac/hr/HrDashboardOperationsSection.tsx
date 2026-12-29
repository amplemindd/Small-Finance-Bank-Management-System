import React from "react";
import type {
  ApiApprovalRequest,
  ApiAuditLog,
} from "@/types/superAdmin";

interface HrDashboardOperationsSectionProps {
  approvals: ApiApprovalRequest[];
  pendingApprovalTotal: number | null;
  auditLogs: ApiAuditLog[];
  loading: boolean;
  approvalError: string | null;
  auditError: string | null;
}

function formatAction(value: string | null | undefined): string {
  if (!value) return "Action unavailable";

  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  const styles: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    REJECTED: "bg-rose-100 text-rose-800",
    ACTIVE: "bg-emerald-100 text-emerald-800",
    INACTIVE: "bg-slate-200 text-slate-700",
  };

  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold tracking-wide ${
        styles[normalized] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {formatAction(normalized)}
    </span>
  );
}

function PanelHeader({
  title,
  count,
}: {
  title: string;
  count?: number | null;
}) {
  return (
    <div className="flex min-h-[58px] items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
      <h2 className="text-[12px] font-bold text-slate-900">
        {title}
        {count !== undefined && count !== null ? ` (${count})` : ""}
      </h2>
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-[11px] leading-5 text-slate-500"
    >
      {children}
    </div>
  );
}

function ErrorState({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-4 text-[11px] leading-5 text-rose-700"
    >
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-2" aria-label="Loading records" aria-busy="true">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-lg bg-slate-50 p-3"
        >
          <div className="h-3 w-3/4 rounded bg-slate-200" />
          <div className="mt-2 h-2 w-1/2 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

function ApprovalCard({ approval }: { approval: ApiApprovalRequest }) {
  const requester =
    approval.users_approval_requests_requested_byTousers?.username ??
    approval.users_approval_requests_requested_byTousers?.email;

  return (
    <article className="flex min-w-0 items-start justify-between gap-3 rounded-lg bg-slate-50 p-3">
      <div className="min-w-0 flex-1">
        <p className="break-words text-[11px] font-bold leading-4 text-slate-900">
          {formatAction(approval.action)}
          {approval.entity_id ? ` · ${approval.entity_id}` : ""}
        </p>

        <p className="mt-1 break-words text-[10px] leading-4 text-slate-500">
          {formatAction(approval.entity_type)}
          {requester ? ` · Requested by ${requester}` : ""}
        </p>

        <p className="mt-1 text-[9px] text-slate-400">
          {formatDate(approval.requested_at)}
        </p>
      </div>

      <StatusBadge status={approval.status} />
    </article>
  );
}

function AuditCard({ log }: { log: ApiAuditLog }) {
  const actor = log.users?.username ?? log.users?.email;

  return (
    <article className="min-w-0 rounded-lg bg-slate-50 p-3">
      <p className="break-words text-[11px] font-bold leading-4 text-slate-900">
        {formatAction(log.action)}
        {log.entity_id ? ` · ${log.entity_id}` : ""}
      </p>

      <p className="mt-1 break-words text-[10px] leading-4 text-slate-500">
        {formatAction(log.entity_type)}
        {actor ? ` · by ${actor}` : ""}
      </p>

      <p className="mt-1 text-[9px] text-slate-400">
        {formatDate(log.created_at)}
      </p>
    </article>
  );
}

export function HrDashboardOperationsSection({
  approvals,
  pendingApprovalTotal,
  auditLogs,
  loading,
  approvalError,
  auditError,
}: HrDashboardOperationsSectionProps) {
  return (
    <section
      aria-label="HR operations"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <section className="min-w-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <PanelHeader
          title="Pending HR Approvals"
          count={pendingApprovalTotal}
        />

        <div className="space-y-2 p-3">
          {loading ? (
            <LoadingState />
          ) : approvalError ? (
            <ErrorState>{approvalError}</ErrorState>
          ) : approvals.length > 0 ? (
            approvals.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} />
            ))
          ) : (
            <EmptyState>
              No pending approval records were returned by the API.
            </EmptyState>
          )}

          {!loading &&
            !approvalError &&
            pendingApprovalTotal !== null &&
            pendingApprovalTotal > approvals.length && (
              <p className="px-1 pt-1 text-[9px] text-slate-500">
                Showing {approvals.length} of {pendingApprovalTotal} records.
              </p>
            )}
        </div>
      </section>

      <section className="min-w-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <PanelHeader title="Recent HR Activities" />

        <div className="space-y-2 p-3">
          {loading ? (
            <LoadingState />
          ) : auditError ? (
            <ErrorState>{auditError}</ErrorState>
          ) : auditLogs.length > 0 ? (
            auditLogs.map((log) => (
              <AuditCard key={log.id} log={log} />
            ))
          ) : (
            <EmptyState>
              No audit activity records were returned by the API.
            </EmptyState>
          )}
        </div>
      </section>
    </section>
  );
}