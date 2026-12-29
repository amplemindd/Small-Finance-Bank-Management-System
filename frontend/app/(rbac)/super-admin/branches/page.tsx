'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangleIcon, BuildingIcon, CheckCircleIcon } from '@/components/icons/BankingIcons';
import { DownloadIcon, PlusIcon, SearchIcon, ShieldIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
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
import type { ApiBranch } from '@/types/superAdmin';
import { exportToCsv, extractApiError, formatEnumLabel } from '@/utils/superAdminHelpers';

function BranchesContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const { hasPermission } = useAuth();
  const canManage = hasPermission('BRANCH_MANAGE');

  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('code');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [editTarget, setEditTarget] = useState<ApiBranch | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<ApiBranch | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fIfsc, setFIfsc] = useState('');
  const [fAddress, setFAddress] = useState('');
  const [fCity, setFCity] = useState('');
  const [fState, setFState] = useState('');
  const [fPincode, setFPincode] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');

  const loadBranches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rbacService.listBranches();
      setBranches(res);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch branches.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadBranches();
    });
    return () => {
      active = false;
    };
  }, [loadBranches]);

  const openAdd = () => {
    setEditTarget(null);
    setFormError(null);
    setFCode('');
    setFName('');
    setFIfsc('');
    setFAddress('');
    setFCity('');
    setFState('');
    setFPincode('');
    setFPhone('');
    setFEmail('');
    setModalOpen(true);
  };

  const openEdit = (br: ApiBranch) => {
    setEditTarget(br);
    setFormError(null);
    setFCode(br.branch_code);
    setFName(br.branch_name);
    setFIfsc(br.ifsc ?? '');
    setFAddress(br.address);
    setFCity(br.city);
    setFState(br.state);
    setFPincode(br.pincode);
    setFPhone(br.phone ?? '');
    setFEmail(br.email ?? '');
    setModalOpen(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!editTarget && fCode.trim().length < 2) {
      setFormError('Branch code must be at least 2 characters.');
      return;
    }
    if (fName.trim().length < 2 || fAddress.trim().length < 5) {
      setFormError('Branch name (min 2 chars) and address (min 5 chars) are required.');
      return;
    }
    if (fCity.trim().length < 2 || fState.trim().length < 2) {
      setFormError('City and State are required.');
      return;
    }
    if (!/^\d{6}$/.test(fPincode.trim())) {
      setFormError('Pincode must be exactly 6 digits.');
      return;
    }
    if (fIfsc.trim() && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(fIfsc.trim().toUpperCase())) {
      setFormError('IFSC must match format BANK0000001.');
      return;
    }

    setSaving(true);
    try {
      if (editTarget) {
        const updated = await rbacService.updateBranch(editTarget.id, {
          branch_name: fName.trim(),
          ifsc: fIfsc.trim() ? fIfsc.trim().toUpperCase() : null,
          address: fAddress.trim(),
          city: fCity.trim(),
          state: fState.trim(),
          pincode: fPincode.trim(),
          phone: fPhone.trim() || null,
          email: fEmail.trim() || null,
        });
        setNotice({
          tone: 'success',
          title: 'Branch Updated',
          message: `${updated.branch_code} (${updated.branch_name}) updated successfully.`,
        });
      } else {
        const created = await rbacService.createBranch({
          branch_code: fCode.trim().toUpperCase(),
          branch_name: fName.trim(),
          ifsc: fIfsc.trim() ? fIfsc.trim().toUpperCase() : null,
          address: fAddress.trim(),
          city: fCity.trim(),
          state: fState.trim(),
          pincode: fPincode.trim(),
          phone: fPhone.trim() || null,
          email: fEmail.trim() || null,
        });
        setNotice({
          tone: 'success',
          title: 'Branch Created',
          message: `${created.branch_code} (${created.branch_name}) created successfully.`,
        });
      }
      setModalOpen(false);
      await loadBranches();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save branch.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmStatusToggle = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusUpdating(true);
    try {
      const updated = await rbacService.updateBranchStatus(statusTarget.id, nextStatus);
      setNotice({
        tone: 'success',
        title: `Branch Marked ${formatEnumLabel(nextStatus)}`,
        message: `${updated.branch_code} (${updated.branch_name}) is now ${formatEnumLabel(updated.status)}.`,
      });
      setStatusTarget(null);
      await loadBranches();
    } catch (err) {
      setNotice({
        tone: 'danger',
        title: 'Status Update Failed',
        message: extractApiError(err, 'Unable to update branch status.'),
      });
      setStatusTarget(null);
    } finally {
      setStatusUpdating(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = branches.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.branch_code.toLowerCase().includes(q) ||
        b.branch_name.toLowerCase().includes(q) ||
        (b.ifsc || '').toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.state.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortBy === 'staff'
        ? (b._count?.employees ?? 0) - (a._count?.employees ?? 0)
        : a.branch_code.localeCompare(b.branch_code)
    );
  }, [branches, query, statusFilter, sortBy]);

  const exportBranchesCsv = () => {
    exportToCsv(
      'sfbms-branches.csv',
      ['Code', 'Branch Name', 'IFSC', 'City', 'State', 'Pincode', 'Phone', 'Outlets', 'Staff', 'Status'],
      filtered.map((b) => [
        b.branch_code,
        b.branch_name,
        b.ifsc ?? '',
        b.city,
        b.state,
        b.pincode,
        b.phone ?? '',
        b._count?.banking_outlets ?? 0,
        b._count?.employees ?? 0,
        b.status,
      ])
    );
  };

  const columns: DataTableColumn<ApiBranch>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (r) => <span className="font-mono-code font-medium text-[#0F172A]">{r.branch_code}</span>,
    },
    {
      key: 'name',
      header: 'Branch Name',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#0F172A]">{r.branch_name}</span>
          <span className="text-xs text-[#64748B]">{r.city}, {r.state}</span>
        </div>
      ),
    },
    {
      key: 'ifsc',
      header: 'IFSC',
      render: (r) => <span className="font-mono-code text-xs text-[#334155]">{r.ifsc || '—'}</span>,
    },
    { key: 'pincode', header: 'Pincode', render: (r) => <span className="font-mono-code text-xs">{r.pincode}</span> },
    { key: 'outlets', header: 'Outlets', render: (r) => r._count?.banking_outlets ?? 0 },
    { key: 'staff', header: 'Staff', render: (r) => r._count?.employees ?? 0 },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(r.status)}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        canManage ? (
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button type="button" onClick={() => openEdit(r)} className="text-[#2563EB] hover:underline cursor-pointer">
              Edit
            </button>
            <button
              type="button"
              onClick={() => setStatusTarget(r)}
              className={`${r.status === 'ACTIVE' ? 'text-[#B91C1C]' : 'text-[#047857]'} hover:underline cursor-pointer`}
            >
              {r.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ) : (
          <span className="text-xs text-[#64748B]">View only</span>
        ),
    },
  ];

  const activeCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const inactiveCount = branches.filter((b) => b.status !== 'ACTIVE').length;
  const ifscCount = branches.filter((b) => Boolean(b.ifsc)).length;

  return (
    <SuperAdminShell
      breadcrumb="Branch Management · Branches"
      title="Branch Management — Branches"
      subtitle="Manage bank branches, IFSC codes, contact details, and operational status."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadBranches()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<DownloadIcon size={15} />}
            disabled={filtered.length === 0}
            onClick={exportBranchesCsv}
          >
            Export CSV
          </Button>
          {canManage ? (
            <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={openAdd}>
              Add Branch
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Branches" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Branches" value={String(branches.length)} meta="All registered branches" tone="primary" icon={<BuildingIcon size={17} />} />
        <KpiCard label="Active Branches" value={String(activeCount)} meta={branches.length ? `${Math.round((activeCount / branches.length) * 100)}% Operational` : '—'} tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Inactive Branches" value={String(inactiveCount)} meta="Currently inactive" tone={inactiveCount > 0 ? 'warning' : 'success'} icon={<AlertTriangleIcon size={17} />} />
        <KpiCard label="Mapped IFSC Codes" value={String(ifscCount)} meta="Branches with IFSC" tone="primary" icon={<ShieldIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="branches-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="branches-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search branch code, name, IFSC, city, state..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Sort By"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              options={[
                { label: 'Branch Code ↑', value: 'code' },
                { label: 'Staff Count ↓', value: 'staff' },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading branches...</div>
        ) : (
          <DataTable
            data={filtered}
            columns={columns}
            rowKey={(r) => r.id}
            emptyMessage="No branches match your search criteria."
          />
        )}
      </section>

      {/* Add / Edit Branch Modal */}
      <ConfirmModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editTarget ? `Edit Branch · ${editTarget.branch_code}` : 'Add New Bank Branch'}
        subtitle={
          editTarget
            ? 'Update branch details and contact information.'
            : 'Register a new bank branch with IFSC and contact details.'
        }
        badgeLabel={editTarget ? 'Edit Branch' : 'New Branch'}
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="branch-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : editTarget ? 'Save Changes' : 'Create Branch'}
            </Button>
          </>
        }
      >
        <form id="branch-form" onSubmit={handleSaveBranch} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Branch Error" message={formError} /> : null}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField
              label="Branch Code"
              placeholder="BR001"
              value={fCode}
              disabled={Boolean(editTarget)}
              onChange={(e) => setFCode(e.target.value)}
            />
            <InputField
              label="IFSC Code (Optional)"
              placeholder="BANK0000001"
              value={fIfsc}
              onChange={(e) => setFIfsc(e.target.value)}
            />
          </div>
          <InputField label="Branch Name" placeholder="Nagpur Main Branch" value={fName} onChange={(e) => setFName(e.target.value)} />
          <InputField label="Address" placeholder="Full branch street address" value={fAddress} onChange={(e) => setFAddress(e.target.value)} />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <InputField label="City" placeholder="Nagpur" value={fCity} onChange={(e) => setFCity(e.target.value)} />
            <InputField label="State" placeholder="Maharashtra" value={fState} onChange={(e) => setFState(e.target.value)} />
            <InputField label="Pincode" placeholder="440001" value={fPincode} onChange={(e) => setFPincode(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Phone (Optional)" placeholder="07122554400" value={fPhone} onChange={(e) => setFPhone(e.target.value)} />
            <InputField label="Email (Optional)" type="email" placeholder="branch@sfbms.in" value={fEmail} onChange={(e) => setFEmail(e.target.value)} />
          </div>
        </form>
      </ConfirmModal>

      {/* Status Confirmation Dialog */}
      <ConfirmModal
        open={Boolean(statusTarget)}
        onClose={() => !statusUpdating && setStatusTarget(null)}
        title={`${statusTarget?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${statusTarget?.branch_code ?? ''}`}
        subtitle={statusTarget?.branch_name}
        badgeLabel="Confirm Action"
        badgeTone={statusTarget?.status === 'ACTIVE' ? 'danger' : 'success'}
        maxWidthClass="max-w-[480px]"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={statusUpdating} onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={statusTarget?.status === 'ACTIVE' ? 'danger-solid' : 'primary'}
              size="sm"
              disabled={statusUpdating}
              onClick={() => void confirmStatusToggle()}
            >
              {statusUpdating
                ? 'Updating...'
                : statusTarget?.status === 'ACTIVE'
                ? 'Confirm Deactivate'
                : 'Confirm Activate'}
            </Button>
          </>
        }
      >
        <AlertBanner
          tone={statusTarget?.status === 'ACTIVE' ? 'danger' : 'info'}
          title="Branch Status Update"
          message={`This will change the branch status to ${
            statusTarget?.status === 'ACTIVE' ? 'Inactive' : 'Active'
          }. Historical branch records are retained for compliance and audit purposes.`}
        />
      </ConfirmModal>
    </SuperAdminShell>
  );
}

export default function SuperAdminBranchesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#475569]">
          Loading branches...
        </div>
      }
    >
      <BranchesContent />
    </Suspense>
  );
}
