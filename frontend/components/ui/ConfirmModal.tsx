'use client';

import React, { useEffect, useId } from 'react';
import { XCircleIcon } from '@/components/rbac/super-admin/SuperAdminIcons';
import { Badge, type BadgeTone } from '@/components/ui/Badge';

export interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  badgeTone?: BadgeTone;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ConfirmModal({
  open,
  onClose,
  title,
  subtitle,
  badgeLabel,
  badgeTone = 'primary',
  maxWidthClass = 'max-w-[540px]',
  children,
  footer,
}: ConfirmModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`shadow-card flex w-full ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id={titleId} className="text-base font-bold leading-6 text-[#0F172A]">{title}</h2>
              {badgeLabel ? <Badge tone={badgeTone}>{badgeLabel}</Badge> : null}
            </div>
            {subtitle ? <p className="text-xs leading-4 text-[#64748B]">{subtitle}</p> : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
          >
            <XCircleIcon size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto px-6 py-5">{children}</div>

        {/* Footer */}
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
