'use client';

import React, { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon } from '@/components/icons/BankingIcons';

export interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  leftIcon?: React.ReactNode;
  error?: string;
  helperText?: string;
  isPassword?: boolean;
}

export function InputField({
  label,
  leftIcon,
  error,
  helperText,
  isPassword = false,
  className = '',
  type = 'text',
  id,
  ...props
}: InputFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const hasError = Boolean(error);

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-medium leading-[18px] text-[#0F172A]">
        {label}
      </label>

      <div
        className={`flex h-11 w-full items-center gap-2.5 rounded-lg bg-white px-3 transition-shadow ${
          hasError
            ? 'border-[1.5px] border-[#FECACA] focus-within:border-[#DC2626]'
            : 'border border-[#CBD5E1] focus-ring'
        }`}
      >
        {leftIcon ? <span className="inline-flex shrink-0 text-[#64748B]">{leftIcon}</span> : null}

        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={hasError}
          className={`w-full min-w-0 bg-transparent text-sm leading-5 text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${className}`}
          {...props}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="inline-flex shrink-0 items-center justify-center rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
          >
            {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        ) : null}
      </div>

      {hasError ? (
        <p className="text-xs leading-4 text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs leading-4 text-[#64748B]">{helperText}</p>
      ) : null}
    </div>
  );
}
