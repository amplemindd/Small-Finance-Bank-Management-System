import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger-outline' | 'danger-solid';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  rightIcon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  size?: 'md' | 'sm';
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#2563EB] text-white hover:bg-[#1D4ED8] border border-transparent disabled:bg-[#E2E8F0] disabled:text-[#64748B]',
  secondary:
    'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] border border-transparent disabled:opacity-60',
  outline:
    'bg-white text-[#0F172A] border border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:opacity-60',
  ghost:
    'bg-transparent text-[#2563EB] hover:bg-[#EFF6FF] border border-transparent disabled:opacity-60',
  'danger-outline':
    'bg-white text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-60',
  'danger-solid':
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent disabled:opacity-60',
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  rightIcon,
  leftIcon,
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const heightCls = size === 'sm' ? 'h-9 px-3.5 text-[13px]' : 'h-11 px-[18px] text-sm';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ${heightCls} ${
        fullWidth ? 'w-full' : ''
      } ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {leftIcon ? <span className="inline-flex shrink-0">{leftIcon}</span> : null}
      <span>{children}</span>
      {rightIcon ? <span className="inline-flex shrink-0">{rightIcon}</span> : null}
    </button>
  );
}
