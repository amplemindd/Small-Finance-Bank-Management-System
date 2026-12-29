import React from 'react';

export interface KpiCardProps {
  label: string;
  value: string | number;
  meta: string;
  icon: React.ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
}

const iconToneStyles: Record<NonNullable<KpiCardProps['tone']>, string> = {
  primary: 'bg-[#EFF6FF] text-[#2563EB]',
  success: 'bg-[#ECFDF5] text-[#047857]',
  warning: 'bg-[#FFFBEB] text-[#B45309]',
  danger: 'bg-[#FEF2F2] text-[#B91C1C]',
};

const metaToneStyles: Record<NonNullable<KpiCardProps['tone']>, string> = {
  primary: 'text-[#64748B]',
  success: 'text-[#047857]',
  warning: 'text-[#B45309]',
  danger: 'text-[#B91C1C]',
};

export function KpiCard({
  label,
  value,
  meta,
  icon,
  tone = 'primary',
}: KpiCardProps) {
  return (
    <div className="shadow-subtle flex flex-col gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium leading-4 text-[#64748B]">{label}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconToneStyles[tone]}`}
        >
          {icon}
        </span>
      </div>
      <div className="text-2xl font-bold leading-8 tracking-[-0.4px] text-[#0F172A]">
        {value}
      </div>
      <div className={`text-xs font-medium leading-4 ${metaToneStyles[tone]}`}>{meta}</div>
    </div>
  );
}
