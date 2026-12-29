'use client';

import React, { useState } from 'react';
import { CheckIcon, CopyIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { formatReferenceId, isUuid } from '@/utils/superAdminHelpers';

export interface CopyableIdProps {
  value?: string | null;
  prefix?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Displays a clean reference ID for UUID values with a one-click Copy action.
 * Always copies the original unmodified ID value to the clipboard.
 */
export function CopyableId({
  value,
  prefix = 'REF',
  compact = true,
  className = '',
}: CopyableIdProps) {
  const [copied, setCopied] = useState(false);

  if (!value) {
    return <span className="text-[#94A3B8]">—</span>;
  }

  const display = isUuid(value) ? formatReferenceId(value, prefix) : value;

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable — fail silently without interrupting view
    }
  };

  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 ${className}`}>
      <span
        className={`font-mono-code ${
          compact
            ? 'rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]'
            : 'break-all text-[11px] font-medium text-[#334155]'
        }`}
        title={compact ? 'Click Copy to copy full record ID' : value}
      >
        {display}
      </span>
      <button
        type="button"
        onClick={(e) => void handleCopy(e)}
        aria-label={copied ? 'Copied ID' : compact ? `Copy full ID for ${display}` : 'Copy ID'}
        title={copied ? 'Copied!' : 'Copy full ID'}
        className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-1.5 text-[11px] font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
      >
        {copied ? (
          <>
            <CheckIcon size={12} className="text-[#047857]" />
            <span className="text-[#047857]">Copied</span>
          </>
        ) : (
          <>
            <CopyIcon size={12} />
            {compact ? null : <span>Copy ID</span>}
          </>
        )}
      </button>
    </span>
  );
}
