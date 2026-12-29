'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PlusIcon, SearchIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { SuperAdminShell, type SuperAdminNotice } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { InputField } from '@/components/ui/InputField';
import { rbacService } from '@/services/rbacService';
import type { ApiSystemParameter } from '@/types/superAdmin';
import {
  extractApiError,
  formatCount,
  formatDateTime,
  formatParameterValueSummary,
  formatTechnicalLabel,
} from '@/utils/superAdminHelpers';

export default function SuperAdminSystemConfigurationPage() {
  const [params, setParams] = useState<ApiSystemParameter[]>([]);
  const [keyFilter, setKeyFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<SuperAdminNotice | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ApiSystemParameter | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pKey, setPKey] = useState('');
  const [pValueJson, setPValueJson] = useState('{\n  "limit": 5\n}');
  const [pDesc, setPDesc] = useState('');
  const [pActive, setPActive] = useState(true);

  const loadParameters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await rbacService.listSystemParameters({
        parameter_key: keyFilter.trim() || undefined,
      });
      setParams(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch system parameters.'));
    } finally {
      setLoading(false);
    }
  }, [keyFilter]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadParameters();
    });
    return () => {
      active = false;
    };
  }, [loadParameters]);

  const openCreate = () => {
    setEditTarget(null);
    setFormError(null);
    setPKey('');
    setPValueJson('{\n  "limit": 5,\n  "lockout_minutes": 15\n}');
    setPDesc('');
    setPActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: ApiSystemParameter) => {
    setEditTarget(item);
    setFormError(null);
    setPKey(item.parameter_key);
    setPValueJson(JSON.stringify(item.parameter_value, null, 2));
    setPDesc(item.description ?? '');
    setPActive(Boolean(item.is_active));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!editTarget && pKey.trim().length < 2) {
      setFormError('Parameter key must be at least 2 characters.');
      return;
    }

    if (pDesc.trim().length > 500) {
      setFormError('Description cannot exceed 500 characters.');
      return;
    }

    let parsedValue: unknown;
    try {
      parsedValue = JSON.parse(pValueJson);
    } catch {
      setFormError('Parameter value must be valid JSON (e.g. {"limit": 5}, true, 20, or "text").');
      return;
    }

    setSaving(true);
    try {
      if (editTarget) {
        await rbacService.updateSystemParameter(editTarget.id, {
          parameter_value: parsedValue,
          description: pDesc.trim() || undefined,
          is_active: pActive,
        });
        setNotice({
          tone: 'success',
          title: 'Parameter Updated',
          message: `Updated ${formatTechnicalLabel(editTarget.parameter_key)}.`,
        });
      } else {
        await rbacService.createSystemParameter({
          parameter_key: pKey.trim().toUpperCase(),
          parameter_value: parsedValue,
          description: pDesc.trim() || undefined,
          is_active: pActive,
        });
        setNotice({
          tone: 'success',
          title: 'Parameter Created',
          message: `Created ${formatTechnicalLabel(pKey.trim())}.`,
        });
      }
      setModalOpen(false);
      await loadParameters();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save system parameter.'));
    } finally {
      setSaving(false);
    }
  };

  const columns: DataTableColumn<ApiSystemParameter>[] = [
    {
      key: 'key',
      header: 'Parameter',
      render: (r) => <span className="font-semibold text-[#0F172A]">{formatTechnicalLabel(r.parameter_key)}</span>,
    },
    {
      key: 'value',
      header: 'Parameter Value',
      render: (r) => (
        <span
          className="inline-block max-w-[300px] truncate rounded bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8]"
          title={JSON.stringify(r.parameter_value)}
        >
          {formatParameterValueSummary(r.parameter_value)}
        </span>
      ),
    },
    { key: 'desc', header: 'Description', render: (r) => r.description || '—' },
    { key: 'effectiveFrom', header: 'Effective From', render: (r) => <span className="font-mono-code text-xs text-[#64748B]">{formatDateTime(r.effective_from)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button type="button" onClick={() => openEdit(r)} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
          Edit
        </button>
      ),
    },
  ];

  return (
    <SuperAdminShell
      breadcrumb="System · System Configuration"
      title="System — Global Configuration Parameters"
      subtitle="Manage global banking configuration parameters and effective policies."
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => void loadParameters()} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="sm" leftIcon={<PlusIcon size={15} />} onClick={openCreate}>
            Add Parameter
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Parameters" message={error} /> : null}

      <section className="shadow-card flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-md">
            <label htmlFor="param-search" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Search Parameters</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3">
              <SearchIcon size={15} className="text-[#64748B]" />
              <input
                id="param-search"
                type="search"
                value={keyFilter}
                onChange={(e) => setKeyFilter(e.target.value)}
                placeholder="Search configuration parameters..."
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>
          <Badge tone="neutral">{formatCount(params.length, 'Parameter')}</Badge>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading system parameters...</div>
        ) : (
          <DataTable data={params} columns={columns} rowKey={(r) => r.id} emptyMessage="No system parameters configured yet." />
        )}
      </section>

      <ConfirmModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editTarget ? `Edit Parameter · ${formatTechnicalLabel(editTarget.parameter_key)}` : 'Create System Parameter'}
        subtitle={
          editTarget
            ? 'Update configuration parameter value, description, and status.'
            : 'Create a new global configuration parameter.'
        }
        badgeLabel={editTarget ? 'Edit Parameter' : 'New Parameter'}
        badgeTone="primary"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="param-form" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : editTarget ? 'Save Changes' : 'Create Parameter'}
            </Button>
          </>
        }
      >
        <form id="param-form" onSubmit={handleSave} className="flex flex-col gap-3.5">
          {formError ? <AlertBanner tone="danger" title="Parameter Error" message={formError} /> : null}
          <InputField
            label="Parameter Key"
            placeholder="MAX_FAILED_LOGIN_ATTEMPTS"
            value={pKey}
            disabled={Boolean(editTarget)}
            onChange={(e) => setPKey(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="param-json-value" className="text-[13px] font-medium text-[#0F172A]">
              Parameter Value
            </label>
            <textarea
              id="param-json-value"
              rows={5}
              value={pValueJson}
              onChange={(e) => setPValueJson(e.target.value)}
              className="font-mono-code w-full rounded-lg border border-[#CBD5E1] bg-white p-3 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
            <span className="text-xs text-[#64748B]">
              Supports structured JSON objects, numbers, booleans, or text values.
            </span>
          </div>
          <InputField
            label="Description (Optional)"
            placeholder="Purpose of this parameter"
            maxLength={500}
            value={pDesc}
            onChange={(e) => setPDesc(e.target.value)}
            helperText={`${pDesc.trim().length}/500 characters`}
          />
          <Checkbox label="Active parameter" checked={pActive} onChange={setPActive} />
        </form>
      </ConfirmModal>
    </SuperAdminShell>
  );
}
