import React from 'react';
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
} from '@/components/icons/BankingIcons';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertBannerProps {
  tone?: AlertTone;
  title: string;
  message: string;
  className?: string;
}

const toneStyles: Record<AlertTone, { box: string; text: string; icon: React.ReactNode }> = {
  info: {
    box: 'bg-[#EFF6FF] border-[#2563EB]/30',
    text: 'text-[#1D4ED8]',
    icon: <AlertCircleIcon size={18} />,
  },
  success: {
    box: 'bg-[#ECFDF5] border-[#A7F3D0]',
    text: 'text-[#047857]',
    icon: <CheckCircleIcon size={18} />,
  },
  warning: {
    box: 'bg-[#FFFBEB] border-[#FDE68A]',
    text: 'text-[#B45309]',
    icon: <AlertTriangleIcon size={18} />,
  },
  danger: {
    box: 'bg-[#FEF2F2] border-[#FECACA]',
    text: 'text-[#B91C1C]',
    icon: <AlertCircleIcon size={18} />,
  },
};

export function AlertBanner({ tone = 'info', title, message, className = '' }: AlertBannerProps) {
  const style = toneStyles[tone];

  return (
    <div className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 ${style.box} ${className}`}>
      <span className={`mt-0.5 shrink-0 ${style.text}`}>{style.icon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={`text-xs font-medium leading-4 ${style.text}`}>{title}</p>
        <p className={`text-xs leading-4 ${style.text}`}>{message}</p>
      </div>
    </div>
  );
}
