'use client';

import React, { useId } from 'react';
import { CheckMarkIcon } from '@/components/icons/BankingIcons';

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export function Checkbox({ label, checked, onChange, id }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label htmlFor={inputId} className="inline-flex cursor-pointer items-center gap-2 select-none">
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition-colors ${
          checked
            ? 'border-[#2563EB] bg-[#2563EB] text-white'
            : 'border-[#CBD5E1] bg-white text-transparent'
        }`}
      >
        <CheckMarkIcon size={12} />
      </span>
      <span className="text-sm leading-5 text-[#475569]">{label}</span>
    </label>
  );
}
