'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircleIcon } from '@/components/icons/BankingIcons';
import { ClipboardCheckIcon, ClockIcon, PlusIcon, SearchIcon, XCircleIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { StructuredDetailsCard } from '@/components/rbac/super-admin/StructuredDetailsCard';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { InputField } from '@/components/ui/InputField';
import { KpiCard } from '@/components/ui/KpiCard';
import { SelectField } from '@/components/ui/SelectField';
import { useAuth } from '@/hooks/useAuth';
import { rbacService } from '@/services/rbacService';
import type { ApiApprovalRequest, ApprovalStatusValue } from '@/types/superAdmin';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminApprovalRequestsPage() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [requests, setRequests] = useState<ApiApprovalRequest[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApprovalStatusValue>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [selectedReq, setSelectedReq] = useState<ApiApprovalRequest | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [deciding, setDeciding] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [cEntityType, setCEntityType] = useState('SYSTEM_PARAMETER');
  const [cEntityId, setCEntityId] = useState('');
  const [cAction, setCAction] = useState('UPDATE');
  const [cJson, setCJson] = useState('{\n  "note": "Requested change"\n}');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listApprovals({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        entity_type: entityFilter.trim() || undefined,
        page: 1,
        limit: 100,
      });
      setRequests(res.items ?? []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch approval requests.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, entityFilter]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadApprovals();
    });
    return () => {
      active = false;
    };
  }, [loadApprovals]);

  const openReview = async (req: ApiApprovalRequest) => {
    setSelectedReq(req);
    setComment(req.decision_reason ?? '');
    setDecisionError(null);
    setDetailLoading(true);
    try {
      const fresh = await rbacService.getApprovalById(req.id);
      setSelectedReq(fresh);
      setComment(fresh.decision_reason ?? '');
    } catch (err) {
      setDecisionError(extractApiError(err, 'Unable to refresh approval details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const applyDecision = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!selectedReq) return;
    setDecisionError(null);
    const trimmed = comment.trim();
    if (decision === 'REJECTED') {
      if (trimmed.length < 3 || trimmed.length > 500) {
        setDecisionError('Rejection reason is required and must be between 3 and 500 characters.');
        return;
      }
    } else if (trimmed.length > 0 && (trimmed.length < 3 || trimmed.length > 500)) {
      setDecisionError('Decision reason must be between 3 and 500 characters when provided.');
      return;
    }
    setDeciding(true);
    try {
      if (decision === 'APPROVED') {
        await rbacService.approveRequest(selectedReq.id, trimmed || undefined);
      } else {
        await rbacService.rejectRequest(selectedReq.id, trimmed);
      }
      setNotice({
        tone: 'success',
        title: `Request ${formatEnumLabel(decision)}`,
        message: `Approval request ${formatReferenceId(selectedReq.id, 'APR')} marked ${formatEnumLabel(decision)}.`,
      });
      setSelectedReq(null);
      await loadApprovals();
    } catch (err) {
      setDecisionError(extractApiError(err, `Failed to mark request ${formatEnumLabel(decision).toLowerCase()}.`));
    } finally {
      setDeciding(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!cEntityType.trim() || !cEntityId.trim() || !cAction.trim()) {
      setCreateError('Entity type, entity ID, and action are required.');
      return;
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
        setCreateError('Request details must be a non-empty JSON object.');
        return;
      }
    } catch {
      setCreateError('Invalid JSON format in request details.');
      return;
    }

    setCreating(true);
    try {
      await rbacService.createApproval({
        entity_type: cEntityType.trim(),
        entity_id: cEntityId.trim(),
        action: cAction.trim(),
        request_data: parsed,
      });
      setCreateOpen(false);
      setCEntityId('');
      setNotice({ tone: 'success', title: 'Approval Created', message: 'New Maker-Checker request submitted.' });
      await loadApprovals();
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to create approval request.'));
    } finally {
      setCreating(false);
    }
  };

  const columns: DataTableColumn<ApiApprovalRequest>[] = [
    {
      key: 'id',
      header: 'Reference',
      render: (r) => <span className="font-mono-code text-xs font-semibold text-[#334155]">{formatReferenceId(r.id, 'APR')}</span>,
    },
    {
      key: 'entity',
      header: 'Request',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-medium text-[#0F172A]">{formatActionLabel(r.action)}</span>
          <span className="text-[11px] text-[#64748B]">{formatEntityLabel(r.entity_type)}</span>
        </div>
      ),
    },
    {
      key: 'by',
      header: 'Requested By',
      render: (r) => r.users_approval_requests_requested_byTousers?.username ?? formatReferenceId(r.requested_by, 'USR'),
    },
    {
      key: 'submitted',
      header: 'Requested At',
      render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.requested_at)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'APPROVED' ? 'success' : r.status === 'PENDING' ? 'warning' : 'danger'}>
          {formatEnumLabel(r.status)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button type="button" onClick={() => void openReview(r)} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
          {r.status === 'PENDING' ? 'Review' : 'View'}
        </button>
      ),
    },
  ];

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  return (
    <SuperAdminShell
      breadcrumb="Operations · Approval Requests"
      title="Operations — All Approval Requests"
      subtitle="Review and track Maker-Checker approval requests across banking operations."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadApprovals()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/operations/pending-approvals')}>
            Pending Queue ({pendingCount})
          </Button>
          <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={() => { setCreateError(null); setCreateOpen(true); }}>
            New Request
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Approvals" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Loaded Requests" value={String(requests.length)} meta="Maker-Checker Tracked" tone="primary" icon={<ClipboardCheckIcon size={17} />} />
        <KpiCard label="Pending Review" value={String(pendingCount)} meta="Awaiting Checker" tone="warning" icon={<ClockIcon size={17} />} />
        <KpiCard label="Approved" value={String(approvedCount)} meta="Completed" tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Rejected" value={String(rejectedCount)} meta="Returned" tone="danger" icon={<XCircleIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <label htmlFor="approvals-entity" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Entity Type Filter</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="approvals-entity"
                type="search"
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                placeholder="Filter by entity (e.g. SYSTEM_PARAMETER, employees)..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <SelectField
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ApprovalStatusValue)}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Pending', value: 'PENDING' },
                { label: 'Approved', value: 'APPROVED' },
                { label: 'Rejected', value: 'REJECTED' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading approval requests...</div>
        ) : (
          <DataTable data={requests} columns={columns} rowKey={(r) => r.id} emptyMessage="No approval requests found." />
        )}
      </section>

      {/* Review / Decision Modal */}
      <ConfirmModal
        open={Boolean(selectedReq)}
        onClose={() => !deciding && setSelectedReq(null)}
        title={selectedReq ? `Review ${formatActionLabel(selectedReq.action)}` : 'Review Request'}
        subtitle={selectedReq ? formatEntityLabel(selectedReq.entity_type) : undefined}
        badgeLabel={selectedReq ? formatEnumLabel(selectedReq.status) : undefined}
        badgeTone={selectedReq?.status === 'APPROVED' ? 'success' : selectedReq?.status === 'PENDING' ? 'warning' : 'danger'}
        footer={
          selectedReq?.status === 'PENDING' ? (
            <>
              <Button variant="outline" size="sm" disabled={deciding} onClick={() => setSelectedReq(null)}>Cancel</Button>
              <Button variant="danger-outline" size="sm" disabled={deciding} onClick={() => void applyDecision('REJECTED')}>
                {deciding ? 'Working...' : 'Reject Request'}
              </Button>
              <Button variant="primary" size="sm" disabled={deciding} onClick={() => void applyDecision('APPROVED')}>
                {deciding ? 'Working...' : 'Approve Request'}
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setSelectedReq(null)}>Close</Button>
          )
        }
      >
        {selectedReq ? (
          <>
            {decisionError ? <AlertBanner tone="danger" title="Decision Failed" message={decisionError} /> : null}
            {detailLoading ? (
              <p className="text-xs text-[#64748B]">Refreshing latest request details...</p>
            ) : null}
            {selectedReq.status === 'PENDING' && currentUser.id === selectedReq.requested_by ? (
              <AlertBanner
                tone="warning"
                title="Maker-Checker Rule"
                message="You submitted this request. Dual-control policy prevents approving or rejecting your own request."
              />
            ) : null}
            <div className="flex flex-col divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="text-[#64748B]">Request ID</span><CopyableId value={selectedReq.id} prefix="APR" compact={false} /></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Action</span><span className="font-semibold text-[#0F172A]">{formatActionLabel(selectedReq.action)}</span></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Module</span><span className="font-medium text-[#0F172A]">{formatEntityLabel(selectedReq.entity_type)}</span></div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="text-[#64748B]">Target Record ID</span><CopyableId value={selectedReq.entity_id} prefix="REF" compact={false} /></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Requested By</span><span className="font-medium text-[#0F172A]">{selectedReq.users_approval_requests_requested_byTousers?.username ?? formatReferenceId(selectedReq.requested_by, 'USR')}</span></div>
              <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Requested At</span><span className="font-mono-code text-[#0F172A]">{formatDateTime(selectedReq.requested_at)}</span></div>
              {selectedReq.users_approval_requests_approved_byTousers ? (
                <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Reviewed By</span><span className="font-medium text-[#0F172A]">{selectedReq.users_approval_requests_approved_byTousers.username}</span></div>
              ) : null}
              {selectedReq.decided_at ? (
                <div className="flex flex-wrap justify-between gap-2 py-2.5"><span className="text-[#64748B]">Decided At</span><span className="font-mono-code text-[#0F172A]">{formatDateTime(selectedReq.decided_at)}</span></div>
              ) : null}
            </div>
            <StructuredDetailsCard
              title="Requested Change Details"
              data={selectedReq.request_data}
              emptyMessage="No additional request details provided."
            />
            {selectedReq.status === 'PENDING' ? (
              <InputField
                label="Checker Decision Reason"
                value={comment}
                maxLength={500}
                helperText={`Optional for approve, required for reject (3–500 characters) · ${comment.trim().length} / 500`}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter verification or rejection reason..."
              />
            ) : selectedReq.decision_reason ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#334155]">
                <span className="font-semibold text-[#0F172A]">Decision Reason: </span>
                <span>{selectedReq.decision_reason}</span>
              </div>
            ) : null}
          </>
        ) : null}
      </ConfirmModal>

      {/* Create Request Modal */}
      <ConfirmModal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="Create Approval Request"
        subtitle="Submit a new approval request for Maker-Checker review."
        badgeLabel="New Request"
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={creating} onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-approval-form" variant="primary" size="sm" disabled={creating}>
              {creating ? 'Submitting...' : 'Submit Request'}
            </Button>
          </>
        }
      >
        <form id="create-approval-form" onSubmit={handleCreate} className="flex flex-col gap-3.5">
          {createError ? <AlertBanner tone="danger" title="Submission Failed" message={createError} /> : null}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Target Module" value={cEntityType} onChange={(e) => setCEntityType(e.target.value)} placeholder="e.g. system_parameters" />
            <InputField label="Action" value={cAction} onChange={(e) => setCAction(e.target.value)} placeholder="e.g. UPDATE" />
          </div>
          <InputField label="Target Record ID" value={cEntityId} onChange={(e) => setCEntityId(e.target.value)} placeholder="Target record ID or code" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="approval-json-input" className="text-[13px] font-medium text-[#0F172A]">Request Details</label>
            <textarea
              id="approval-json-input"
              rows={4}
              value={cJson}
              onChange={(e) => setCJson(e.target.value)}
              className="font-mono-code w-full rounded-lg border border-[#CBD5E1] bg-white p-3 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
            <span className="text-xs text-[#64748B]">Provide structured request details in JSON format.</span>
          </div>
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
