import React from 'react';
import { CopyableId } from '@/components/rbac/super-admin/CopyableId';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import {
  formatActionLabel,
  formatDateOnly,
  formatDateTime,
  formatEntityLabel,
  formatEnumLabel,
  formatTechnicalLabel,
  isUuid,
} from '@/utils/superAdminHelpers';

const STATUS_TONES: Record<string, BadgeTone> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  COMPLETED: 'success',
  PENDING: 'warning',
  ON_LEAVE: 'warning',
  AUDIT: 'warning',
  INACTIVE: 'danger',
  REJECTED: 'danger',
  TERMINATED: 'danger',
  LOCKED: 'danger',
  SUSPENDED: 'danger',
};

export function formatFieldLabel(key: string): string {
  return formatTechnicalLabel(key);
}

function isIsoDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isIsoDateTime(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value);
}

function renderScalarValue(value: unknown, fieldKey: string): React.ReactNode {
  if (value === null || value === undefined || value === '') {
    return <span className="text-[#94A3B8]">—</span>;
  }

  if (typeof value === 'boolean') {
    return <Badge tone={value ? 'success' : 'neutral'}>{value ? 'Yes' : 'No'}</Badge>;
  }

  if (typeof value === 'number') {
    return <span className="font-mono-code font-medium text-[#0F172A]">{value.toLocaleString('en-IN')}</span>;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const upper = trimmed.toUpperCase();
    const lowerKey = fieldKey.toLowerCase();

    if (
      (lowerKey.includes('status') || STATUS_TONES[upper]) &&
      STATUS_TONES[upper]
    ) {
      return <Badge tone={STATUS_TONES[upper]}>{formatEnumLabel(upper)}</Badge>;
    }

    if (lowerKey.includes('entity_type') || lowerKey === 'entity') {
      return <span className="font-medium text-[#0F172A]">{formatEntityLabel(trimmed)}</span>;
    }

    if (lowerKey === 'action') {
      return <span className="font-medium text-[#0F172A]">{formatActionLabel(trimmed)}</span>;
    }

    if (isIsoDateOnly(trimmed)) {
      return <span className="font-mono-code font-medium text-[#0F172A]">{formatDateOnly(trimmed)}</span>;
    }

    if (isIsoDateTime(trimmed)) {
      return <span className="font-mono-code font-medium text-[#0F172A]">{formatDateTime(trimmed)}</span>;
    }

    if (isUuid(trimmed)) {
      return <CopyableId value={trimmed} compact />;
    }

    if (/^[A-Z0-9]+_[A-Z0-9_]+$/.test(trimmed)) {
      return <span className="break-words font-medium text-[#0F172A]">{formatTechnicalLabel(trimmed)}</span>;
    }

    return <span className="break-words font-medium text-[#0F172A]">{trimmed}</span>;
  }

  return <span className="break-words text-[#0F172A]">{String(value)}</span>;
}

export interface StructuredDetailsCardProps {
  data: unknown;
  title?: string;
  emptyMessage?: string;
}

export function StructuredDetailsCard({
  data,
  title,
  emptyMessage = 'No details provided.',
}: StructuredDetailsCardProps) {
  if (data === null || data === undefined) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
        {emptyMessage}
      </div>
    );
  }

  // Handle scalar root values (e.g. system parameter value = 5 / true / "text")
  if (typeof data !== 'object') {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
        {title ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
            {title}
          </span>
        ) : null}
        <div>{renderScalarValue(data, title || 'value')}</div>
      </div>
    );
  }

  // Handle root array
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return (
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
          {emptyMessage}
        </div>
      );
    }

    const allPrimitives = data.every((item) => item === null || typeof item !== 'object');
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        {title ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
            {title}
          </span>
        ) : null}
        {allPrimitives ? (
          <div className="flex flex-wrap gap-1.5">
            {data.map((item, idx) => (
              <Badge key={idx} tone="neutral">
                {item === null || item === undefined
                  ? '—'
                  : typeof item === 'string' && /^[A-Z0-9]+_[A-Z0-9_]+$/.test(item.trim())
                  ? formatEnumLabel(item)
                  : String(item)}
              </Badge>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {data.map((item, idx) => (
              <StructuredDetailsCard
                key={idx}
                title={`Item ${idx + 1}`}
                data={item}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const entries = Object.entries(data as Record<string, unknown>);
  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
      {title ? (
        <div className="border-b border-[#E2E8F0] bg-white px-4 py-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
            {title}
          </span>
        </div>
      ) : null}
      <dl className="divide-y divide-[#E2E8F0]/80 px-4">
        {entries.map(([key, value]) => {
          const isNestedObj =
            value !== null &&
            typeof value === 'object' &&
            (!Array.isArray(value) || value.some((v) => v !== null && typeof v === 'object'));

          if (isNestedObj) {
            return (
              <div key={key} className="flex flex-col gap-2 py-3">
                <dt className="text-xs font-medium text-[#64748B]">{formatFieldLabel(key)}</dt>
                <dd>
                  <StructuredDetailsCard data={value} emptyMessage="None" />
                </dd>
              </div>
            );
          }

          if (Array.isArray(value)) {
            return (
              <div key={key} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                <dt className="text-xs font-medium text-[#64748B]">{formatFieldLabel(key)}</dt>
                <dd className="flex flex-wrap justify-start gap-1.5 sm:justify-end">
                  {value.length === 0 ? (
                    <span className="text-xs text-[#94A3B8]">—</span>
                  ) : (
                    value.map((item, idx) => (
                      <Badge key={idx} tone="neutral">
                        {item === null || item === undefined
                          ? '—'
                          : typeof item === 'string' && /^[A-Z0-9]+_[A-Z0-9_]+$/.test(item.trim())
                          ? formatEnumLabel(item)
                          : String(item)}
                      </Badge>
                    ))
                  )}
                </dd>
              </div>
            );
          }

          return (
            <div key={key} className="flex flex-col justify-between gap-1 py-3 text-xs sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 font-medium text-[#64748B]">{formatFieldLabel(key)}</dt>
              <dd className="min-w-0 text-left sm:text-right">
                {renderScalarValue(value, key)}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
