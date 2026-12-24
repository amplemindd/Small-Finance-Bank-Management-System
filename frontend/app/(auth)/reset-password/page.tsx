'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, LockIcon } from '@/components/icons/BankingIcons';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InputField } from '@/components/ui/InputField';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/utils/apiClient';
import { evaluatePasswordPolicy } from '@/utils/validation';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { resetEmail, internalResetToken, completePasswordReset } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const policy = evaluatePasswordPolicy(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token') || params.get('resetToken');
    const effectiveResetToken = urlToken || internalResetToken;

    const nextErrors: { newPassword?: string; confirmPassword?: string } = {};

    if (!policy.valid) {
      nextErrors.newPassword = policy.error;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match. Please re-enter the same password.';
    }

    if (nextErrors.newPassword || nextErrors.confirmPassword) {
      setErrors(nextErrors);
      return;
    }

    if (!effectiveResetToken) {
      setApiError('Password reset token is missing or expired. Please request a new reset link.');
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await completePasswordReset(effectiveResetToken, newPassword);
      router.push('/login');
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to reset password. Please request a new link.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const liveMismatch =
    Boolean(confirmPassword) && Boolean(newPassword) && newPassword !== confirmPassword;

  return (
    <AuthSplitShell
      headline="Complete Password Reset"
      subtitle="Choose a strong new password to protect your Small Finance Bank account."
      topRightLabel="Password Update"
    >
      <Badge tone="success">RESET PASSWORD</Badge>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
          Set a new password
        </h2>
        <p className="text-sm leading-5 text-[#475569]">
          Enter and confirm a new password for {resetEmail ?? 'your SFBMS account'}.
        </p>
      </div>

      {apiError ? (
        <AlertBanner tone="danger" title="Password Reset Failed" message={apiError} />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <InputField
          label="New Password"
          name="newPassword"
          autoComplete="new-password"
          placeholder="Enter your new password"
          isPassword
          leftIcon={<LockIcon size={18} />}
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (errors.newPassword) setErrors((prev) => ({ ...prev, newPassword: undefined }));
          }}
          error={errors.newPassword}
        />

        <InputField
          label="Confirm New Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          isPassword
          leftIcon={<LockIcon size={18} />}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
          }}
          error={
            errors.confirmPassword ??
            (liveMismatch ? 'Passwords do not match.' : undefined)
          }
        />

        {/* Compact Password Policy Checklist */}
        <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:grid-cols-2">
          {policy.rules.map((rule) => (
            <div key={rule.id} className="flex items-center gap-1.5 text-xs">
              <CheckCircleIcon
                size={14}
                className={rule.passed ? 'shrink-0 text-[#047857]' : 'shrink-0 text-[#94A3B8]'}
              />
              <span className={rule.passed ? 'text-[#0F172A]' : 'text-[#64748B]'}>{rule.label}</span>
            </div>
          ))}
        </div>

        <AlertBanner
          tone="warning"
          title="Active Devices Signed Out"
          message="After resetting your password, you will be redirected to the Login page."
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isSubmitting}
          rightIcon={<ArrowRightIcon size={16} />}
        >
          {isSubmitting ? 'Resetting Password...' : 'Reset Password'}
        </Button>
      </form>

      <Link
        href="/login"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
      >
        <ArrowLeftIcon size={16} />
        <span>Back to Login</span>
      </Link>
    </AuthSplitShell>
  );
}
