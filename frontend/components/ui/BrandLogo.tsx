import React from 'react';
import { BankIcon } from '@/components/icons/BankingIcons';

export interface BrandLogoProps {
  theme?: 'light' | 'dark';
}

export function BrandLogo({ theme = 'light' }: BrandLogoProps) {
  const isDark = theme === 'dark';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
          isDark ? 'bg-[#2563EB] text-white' : 'bg-[#0B1F3A] text-white'
        }`}
      >
        <BankIcon size={20} />
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
          SFBMS
        </span>
        <span className={`text-[11px] font-medium ${isDark ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
          Small Finance Bank
        </span>
      </div>
    </div>
  );
}
