'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BuildingIcon, CheckCircleIcon } from '@/components/icons/BankingIcons';
import { MapPinIcon, PlusIcon, SearchIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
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
import type { ApiBranch, ApiOutlet } from '@/types/superAdmin';
import { extractApiError, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

export default function SuperAdminOutletsPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('OUTLET_MANAGE');

  const [outlets, setOutlets] = useState<ApiOutlet[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [query, setQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ApiOutlet | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [oBranchId, setOBranchId] = useState('');
  const [oCode, setOCode] = useState('');
  const [oName, setOName] = useState('');
  const [oType, setOType] = useState('MICRO_ATM');
  const [oAddress, setOAddress] = useState('');
  const [oCity, setOCity] = useState('');
  const [oState, setOState] = useState('');
  const [oPincode, setOPincode] = useState('');
  const [oRuralClass, setORuralClass] = useState('URBAN');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [outList, brList] = await Promise.all([
        rbacService.listOutlets(),
        rbacService.listBranches(),
      ]);
      setOutlets(outList);
      setBranches(brList);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch banking outlets.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const activeBranches = useMemo(() => branches.filter((b) => b.status === 'ACTIVE'), [branches]);

  const openAdd = () => {
    setEditTarget(null);
    setFormError(null);
    setOBranchId(activeBranches[0]?.id ?? '');
    setOCode('');
    setOName('');
    setOType('MICRO_ATM');
    setOAddress('');
    setOCity(activeBranches[0]?.city ?? '');
    setOState(activeBranches[0]?.state ?? '');
    setOPincode('');
    setORuralClass('URBAN');
    setModalOpen(true);
  };

  const openEdit = (outlet: ApiOutlet) => {
    setEditTarget(outlet);
    setFormError(null);
    setOBranchId(outlet.branch_id);
    setOCode(outlet.outlet_code ?? '');
    setOName(outlet.outlet_name);
    setOType(outlet.outlet_type);
    setOAddress(outlet.address);
    setOCity(outlet.city);
    setOState(outlet.state);
    setOPincode(outlet.pincode);
    setORuralClass(outlet.rural_class ?? '');
    setModalOpen(true);
  };

  const handleSaveOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!oBranchId) {
      setFormError('Select an active parent branch.');
      return;
    }
    if (!editTarget && oCode.trim().length < 2) {
      setFormError('Outlet code (min 2 chars) is required.');
      return;
    }
    if (oName.trim().length < 2 || oAddress.trim().length < 5) {
      setFormError('Outlet name (min 2 chars) and address (min 5 chars) are required.');
      return;
    }
    if (!/^\d{6}$/.test(oPincode.trim())) {
      setFormError('Pincode must be exactly 6 digits.');
      return;
    }

    setSaving(true);
    try {
      if (editTarget) {
        await rbacService.updateOutlet(editTarget.id, {
          branch_id: oBranchId,
          outlet_name: oName.trim(),
          outlet_type: oType.trim(),
          address: oAddress.trim(),
          city: oCity.trim(),
          state: oState.trim(),
          pincode: oPincode.trim(),
          rural_class: oRuralClass.trim() || null,
        });
        setNotice({ tone: 'success', title: 'Outlet Updated', message: `${oName.trim()} updated successfully.` });
      } else {
        await rbacService.createOutlet({
          branch_id: oBranchId,
          outlet_code: oCode.trim().toUpperCase(),
          outlet_name: oName.trim(),
          outlet_type: oType.trim(),
          address: oAddress.trim(),
          city: oCity.trim(),
          state: oState.trim(),
          pincode: oPincode.trim(),
          rural_class: oRuralClass.trim() || null,
        });
        setNotice({ tone: 'success', title: 'Outlet Created', message: `${oCode.trim().toUpperCase()} created successfully.` });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save outlet.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (outlet: ApiOutlet) => {
    const nextStatus = outlet.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await rbacService.updateOutlet(outlet.id, { status: nextStatus });
      setNotice({
        tone: 'success',
        title: `Outlet Marked ${formatEnumLabel(nextStatus)}`,
        message: `${outlet.outlet_code || outlet.outlet_name} status changed to ${formatEnumLabel(nextStatus)}.`,
      });
      await loadData();
    } catch (err) {
      setNotice({ tone: 'danger', title: 'Update Failed', message: extractApiError(err) });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return outlets.filter((o) => {
      if (branchFilter !== 'ALL' && o.branch_id !== branchFilter) return false;
      if (typeFilter !== 'ALL' && o.outlet_type !== typeFilter) return false;
      if (!q) return true;
      return (
        (o.outlet_code || '').toLowerCase().includes(q) ||
        o.outlet_name.toLowerCase().includes(q) ||
        (o.branches?.branch_name || '').toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [outlets, query, branchFilter, typeFilter]);

  const distinctTypes = useMemo(
    () => [...new Set(outlets.map((o) => o.outlet_type))],
    [outlets]
  );

  const columns: DataTableColumn<ApiOutlet>[] = [
    {
      key: 'code',
      header: 'Outlet Code',
      render: (r) => <span className="font-mono-code font-medium text-[#0F172A]">{r.outlet_code || '—'}</span>,
    },
    {
      key: 'name',
      header: 'Outlet Name',
      render: (r) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#0F172A]">{r.outlet_name}</span>
          <span className="text-xs text-[#64748B]">{r.city}, {r.state}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Outlet Type',
      render: (r) => <span className="text-xs font-medium text-[#334155]">{formatEnumLabel(r.outlet_type)}</span>,
    },
    {
      key: 'parent',
      header: 'Parent Branch',
      render: (r) =>
        r.branches ? `${r.branches.branch_code} · ${r.branches.branch_name}` : formatReferenceId(r.branch_id, 'BR'),
    },
    { key: 'rural', header: 'Rural Class', render: (r) => (r.rural_class ? formatEnumLabel(r.rural_class) : '—') },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.status === 'ACTIVE' ? 'success' : 'danger'}>{formatEnumLabel(r.status || 'ACTIVE')}</Badge>,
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
              onClick={() => void toggleStatus(r)}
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

  const activeOutlets = outlets.filter((o) => o.status === 'ACTIVE').length;
  const ruralCount = outlets.filter((o) => (o.rural_class || '').toUpperCase().includes('RURAL')).length;

  return (
    <SuperAdminShell
      breadcrumb="Branch Management · Banking Outlets"
      title="Branch Management — Banking Outlets"
      subtitle="Manage Micro ATMs, BC points, and CSP centers linked to active parent branches."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/branches/departments')}>
            Departments
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          {canManage ? (
            <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={openAdd}>
              Add Outlet
            </Button>
          ) : null}
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Outlets" message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Outlets" value={String(outlets.length)} meta={`Across ${branches.length} Branches`} tone="primary" icon={<MapPinIcon size={17} />} />
        <KpiCard label="Active Outlets" value={String(activeOutlets)} meta={outlets.length ? `${Math.round((activeOutlets / outlets.length) * 100)}% Operational` : '—'} tone="success" icon={<CheckCircleIcon size={17} />} />
        <KpiCard label="Rural Outlets" value={String(ruralCount)} meta="Rural classification" tone="primary" icon={<BuildingIcon size={17} />} />
        <KpiCard label="Outlet Types" value={String(distinctTypes.length)} meta={distinctTypes.map(formatEnumLabel).join(', ') || 'None yet'} tone="success" icon={<MapPinIcon size={17} />} />
      </div>

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <label htmlFor="outlets-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="outlets-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search outlet code, name, branch, city..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Parent Branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              options={[
                { label: 'All Branches', value: 'ALL' },
                ...branches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id })),
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <SelectField
              label="Outlet Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { label: 'All Types', value: 'ALL' },
                ...distinctTypes.map((t) => ({ label: formatEnumLabel(t), value: t })),
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading outlets...</div>
        ) : (
          <DataTable
            data={filtered}
            columns={columns}
            rowKey={(r) => r.id}
            emptyMessage="No banking outlets found."
          />
        )}
      </section>

      <ConfirmModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editTarget ? `Edit Outlet · ${editTarget.outlet_code ?? ''}` : 'Register Banking Outlet'}
        subtitle={
          editTarget
            ? 'Update outlet details and parent branch assignment.'
            : 'Register a new banking outlet under an active branch.'
        }
        badgeLabel={editTarget ? 'Edit Outlet' : 'New Outlet'}
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="outlet-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : editTarget ? 'Save Changes' : 'Register Outlet'}
            </Button>
          </>
        }
      >
        <form id="outlet-form" onSubmit={handleSaveOutlet} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Outlet Error" message={formError} /> : null}
          <SelectField
            label="Parent Branch (Active)"
            value={oBranchId}
            onChange={(e) => setOBranchId(e.target.value)}
            options={
              activeBranches.length > 0
                ? activeBranches.map((b) => ({ label: `${b.branch_code} · ${b.branch_name}`, value: b.id }))
                : [{ label: 'No active branches available', value: '' }]
            }
          />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InputField label="Outlet Code" placeholder="OUT001" value={oCode} disabled={Boolean(editTarget)} onChange={(e) => setOCode(e.target.value)} />
            <SelectField
              label="Outlet Type"
              value={oType}
              onChange={(e) => setOType(e.target.value)}
              options={[
                { label: 'Micro ATM', value: 'MICRO_ATM' },
                { label: 'BC Point', value: 'BC_POINT' },
                { label: 'CSP Center', value: 'CSP_CENTER' },
                { label: 'Ultra Small', value: 'ULTRA_SMALL' },
              ]}
            />
          </div>
          <InputField label="Outlet Name" placeholder="Sitabuldi Micro ATM" value={oName} onChange={(e) => setOName(e.target.value)} />
          <InputField label="Address" placeholder="Street address (min 5 chars)" value={oAddress} onChange={(e) => setOAddress(e.target.value)} />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <InputField label="City" placeholder="Nagpur" value={oCity} onChange={(e) => setOCity(e.target.value)} />
            <InputField label="State" placeholder="Maharashtra" value={oState} onChange={(e) => setOState(e.target.value)} />
            <InputField label="Pincode" placeholder="440012" value={oPincode} onChange={(e) => setOPincode(e.target.value)} />
          </div>
          <SelectField
            label="Rural / Urban Classification"
            value={oRuralClass}
            onChange={(e) => setORuralClass(e.target.value)}
            options={[
              { label: 'Urban', value: 'URBAN' },
              { label: 'Semi-Urban', value: 'SEMI_URBAN' },
              { label: 'Rural', value: 'RURAL' },
            ]}
          />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
