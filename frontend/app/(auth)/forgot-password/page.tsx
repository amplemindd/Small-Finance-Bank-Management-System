'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { ArrowLeftIcon, ArrowRightIcon, MailIcon } from '@/components/icons/BankingIcons';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InputField } from '@/components/ui/InputField';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/utils/apiClient';
import { validateEmail } from '@/utils/validation';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetResult, setResetResult] = useState<{
    email: string;
    message: string;
    hasResetToken: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const check = validateEmail(email);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const trimmed = email.trim();
    setError(undefined);
    setIsSubmitting(true);

    try {
      const result = await requestPasswordReset(trimmed);
      setResetResult({
        email: trimmed,
        message: result.message,
        hasResetToken: result.hasResetToken,
      });
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      headline="Password Reset Request"
      subtitle="Submit your registered email address to verify your identity and reset your password."
      topRightLabel="Account Recovery"
    >
      <Link
        href="/login"
        className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
      >
        <ArrowLeftIcon size={16} />
        <span>Back to Sign In</span>
      </Link>

      <Badge tone="neutral">ACCOUNT RECOVERY</Badge>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
          Forgot your password?
        </h2>
        <p className="text-sm leading-5 text-[#475569]">
          Enter your registered email address and we will send you a password reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <InputField
          label="Email Address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="user@sfbms.in"
          leftIcon={<MailIcon size={18} />}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(undefined);
            if (apiError) setApiError(null);
            if (resetResult) setResetResult(null);
          }}
          error={error}
        />

        {apiError ? (
          <AlertBanner tone="danger" title="Request Failed" message={apiError} />
        ) : resetResult ? (
          <div className="flex flex-col gap-3">
            <AlertBanner
              tone={resetResult.hasResetToken ? 'success' : 'info'}
              title={resetResult.hasResetToken ? 'Password Reset Link Sent' : 'Reset Request Processed'}
              message={
                resetResult.hasResetToken
                  ? `A password reset link has been generated for your registered email address (${resetResult.email}). Click the link below to continue.`
                  : resetResult.message
              }
            />

            {resetResult.hasResetToken ? (
              <Link
                href="/reset-password"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-sm font-medium text-[#2563EB] transition-colors hover:bg-[#EFF6FF]"
              >
                <span>Open Password Reset Link</span>
                <ArrowRightIcon size={16} />
              </Link>
            ) : null}
          </div>
        ) : (
          <AlertBanner
            tone="info"
            title="15-Minute Expiry"
            message="For your protection, password reset links expire automatically after 15 minutes."
          />
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isSubmitting}
          rightIcon={<ArrowRightIcon size={16} />}
        >
          {isSubmitting
            ? 'Sending Reset Link...'
            : resetResult
              ? 'Resend Reset Link'
              : 'Send Reset Link'}
        </Button>
      </form>
    </AuthSplitShell>
  );
}
