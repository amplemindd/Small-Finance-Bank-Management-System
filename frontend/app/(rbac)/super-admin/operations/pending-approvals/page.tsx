'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { StructuredDetailsCard } from '@/components/rbac/super-admin/StructuredDetailsCard';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InputField } from '@/components/ui/InputField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiApprovalRequest } from '@/types/superAdmin';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminPendingApprovalsPage() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState<ApiApprovalRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [selectedDetail, setSelectedDetail] = useState<ApiApprovalRequest | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [decisionReason, setDecisionReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [deciding, setDeciding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listApprovals({ status: 'PENDING', page: 1, limit: 100 });
      const list = res.items ?? [];
      setItems(list);
      setSelectedId((prev) => {
        const nextId = list.some((i) => i.id === prev) ? prev : list[0]?.id ?? '';
        const match = list.find((i) => i.id === nextId) ?? null;
        setSelectedDetail(match);
        return nextId;
      });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load pending approvals queue.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadPending();
    });
    return () => {
      active = false;
    };
  }, [loadPending]);

  const handleSelectItem = async (item: ApiApprovalRequest) => {
    setSelectedId(item.id);
    setSelectedDetail(item);
    setDecisionReason('');
    setDetailLoading(true);
    try {
      const fresh = await rbacService.getApprovalById(item.id);
      setSelectedDetail(fresh);
    } catch (err) {
      setNotice({ tone: 'warning', title: 'Detail Refresh Warning', message: extractApiError(err) });
    } finally {
      setDetailLoading(false);
    }
  };

  const active = useMemo(
    () =>
      selectedDetail?.id === selectedId
        ? selectedDetail
        : items.find((i) => i.id === selectedId) ?? items[0] ?? null,
    [items, selectedDetail, selectedId]
  );

  const handleDecision = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!active) return;
    const trimmed = decisionReason.trim();
    if (decision === 'REJECTED') {
      if (trimmed.length < 3 || trimmed.length > 500) {
        setNotice({
          tone: 'warning',
          title: 'Rejection Reason Required',
          message: 'Enter between 3 and 500 characters to reject a request.',
        });
        return;
      }
    } else if (trimmed.length > 0 && (trimmed.length < 3 || trimmed.length > 500)) {
      setNotice({
        tone: 'warning',
        title: 'Invalid Decision Reason',
        message: 'Decision reason must be between 3 and 500 characters when provided.',
      });
      return;
    }

    setDeciding(true);
    try {
      if (decision === 'APPROVED') {
        await rbacService.approveRequest(active.id, trimmed || undefined);
      } else {
        await rbacService.rejectRequest(active.id, trimmed);
      }
      setDecisionReason('');
      setNotice({
        tone: 'success',
        title: `Request ${formatEnumLabel(decision)}`,
        message: `${formatActionLabel(active.action)} (${formatEntityLabel(active.entity_type)}) was marked ${formatEnumLabel(decision)}.`,
      });
      await loadPending();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Decision Failed', message: extractApiError(err) });
    } finally {
      setDeciding(false);
    }
  };

  return (
    <SuperAdminShell
      breadcrumb="Operations · Pending Approvals"
      title={`Operations — Pending Approvals Queue (${items.length})`}
      subtitle="Review pending approval requests and record approve or reject decisions."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadPending()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/operations/approvals')}>
            All Requests
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Queue Load Failed" message={error} /> : null}

      {loading ? (
        <div className="shadow-card rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
          Loading pending approvals queue...
        </div>
      ) : items.length === 0 ? (
        <div className="shadow-card rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">No pending approval requests in the queue.</p>
          <p className="mt-1 text-xs text-[#64748B]">View decided requests in Approval Requests.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="shadow-card flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-5">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Awaiting Checker Decision ({items.length})
            </h2>
            <div className="flex flex-col gap-2.5">
              {items.map((item) => {
                const isSelected = active?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelectItem(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#EFF6FF]/60'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {formatActionLabel(item.action)} · {formatEntityLabel(item.entity_type)}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                        by {item.users_approval_requests_requested_byTousers?.username ?? formatReferenceId(item.requested_by, 'USR')} · {formatDateTime(item.requested_at)}
                      </p>
                    </div>
                    <Badge tone="warning">Pending</Badge>
                  </button>
                );
              })}
            </div>
          </section>

          {active ? (
            <section className="shadow-card flex flex-col justify-between gap-5 rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-7">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="text-base font-bold text-[#0F172A]">
                      {formatActionLabel(active.action)} · {formatEntityLabel(active.entity_type)}
                    </h2>
                    <span className="text-xs text-[#64748B]">
                      {detailLoading ? 'Refreshing request details...' : 'Review the requested changes below before deciding.'}
                    </span>
                  </div>
                  <Badge tone="warning">{formatEnumLabel(active.status)}</Badge>
                </div>

                {currentUser.id === active.requested_by ? (
                  <AlertBanner
                    tone="warning"
                    title="Maker-Checker Rule"
                    message="You submitted this request. Dual-control policy prevents approving or rejecting your own request."
                  />
                ) : null}

                <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="font-medium text-[#64748B]">Request ID</span>
                    <CopyableId value={active.id} prefix="APR" compact={false} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="font-medium text-[#64748B]">Target Record ID</span>
                    <CopyableId value={active.entity_id} compact={false} />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span className="font-medium text-[#64748B]">Requested By</span>
                    <span className="font-semibold text-[#0F172A]">
                      {active.users_approval_requests_requested_byTousers?.username ?? formatReferenceId(active.requested_by, 'USR')}
                      {active.users_approval_requests_requested_byTousers?.email
                        ? ` (${active.users_approval_requests_requested_byTousers.email})`
                        : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span className="font-medium text-[#64748B]">Requested At</span>
                    <span className="font-mono-code font-medium text-[#0F172A]">{formatDateTime(active.requested_at)}</span>
                  </div>
                </div>

                <StructuredDetailsCard
                  title="Requested Change Details"
                  data={active.request_data}
                  emptyMessage="No additional change fields were provided in this request."
                />

                <InputField
                  label="Checker Decision Reason"
                  value={decisionReason}
                  maxLength={500}
                  helperText={`Optional for approve, required for reject (3–500 characters) · ${decisionReason.trim().length} / 500`}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  placeholder="Enter decision reason..."
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="danger-outline" size="md" disabled={deciding} onClick={() => void handleDecision('REJECTED')}>
                  {deciding ? 'Processing...' : 'Reject Request'}
                </Button>
                <Button variant="primary" size="md" disabled={deciding} onClick={() => void handleDecision('APPROVED')}>
                  {deciding ? 'Processing...' : 'Approve Request'}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </SuperAdminShell>
  );
}
