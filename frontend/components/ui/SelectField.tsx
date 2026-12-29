'use client';

import React, { useId } from 'react';
import { ChevronDownIcon } from '@/components/rbac/super-admin/SuperAdminIcons';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
}

export function SelectField({
  label,
  options,
  error,
  id,
  className = '',
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label htmlFor={selectId} className="text-[13px] font-medium leading-[18px] text-[#0F172A]">
          {label}
        </label>
      ) : null}

      <div className="relative flex w-full items-center">
        <select
          id={selectId}
          className={`h-10 w-full appearance-none rounded-lg border border-[#CBD5E1] bg-white pl-3 pr-9 text-sm text-[#0F172A] transition-shadow focus:border-[#2563EB] focus:outline-none focus:ring-3 focus:ring-[#2563EB]/20 cursor-pointer ${
            error ? 'border-[#FECACA]' : ''
          } ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 text-[#64748B]">
          <ChevronDownIcon size={15} />
        </span>
      </div>

      {error ? (
        <p className="text-xs leading-4 text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
