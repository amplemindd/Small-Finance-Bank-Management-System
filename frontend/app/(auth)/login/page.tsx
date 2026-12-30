'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { ArrowRightIcon, LockIcon, UserIcon } from '@/components/icons/BankingIcons';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { InputField } from '@/components/ui/InputField';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/utils/apiClient';
import { validateIdentifier, validatePasswordRequired } from '@/utils/validation';

export default function LoginPage() {
  const router = useRouter();
  const { notice, clearNotice, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotice();
    setApiError(null);

    const idCheck = validateIdentifier(identifier);
    const pwCheck = validatePasswordRequired(password, 'Password');

    if (!idCheck.valid || !pwCheck.valid) {
      setErrors({
        identifier: idCheck.error,
        password: pwCheck.error,
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
     const loggedInUser = await login(identifier, password, rememberDevice);

console.log('Logged-in user roles:', loggedInUser.roles);

// Redirect based on role
if (loggedInUser.roles.includes('SUPER_ADMIN')) {
  router.push('/super-admin/dashboard');
} else if (loggedInUser.roles.includes('HR_ADMIN')) {
  router.push('/hr');
} else {
  router.push('/profile');
}
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Invalid credentials. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      headline="Small Finance Bank Management System"
      subtitle="Sign in securely to access your account details, manage security preferences, and monitor active sessions."
      topRightLabel="24×7 Banking Support"
    >
      <Badge tone="primary">SECURE SIGN IN</Badge>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
          Sign in to your account
        </h2>
        <p className="text-sm leading-5 text-[#475569]">
          Enter your email or username and password to access your banking account.
        </p>
      </div>

      {apiError ? (
        <AlertBanner tone="danger" title="Sign In Failed" message={apiError} />
      ) : notice ? (
        <AlertBanner tone={notice.tone} title={notice.title} message={notice.message} />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <InputField
          label="Email or Username"
          name="identifier"
          autoComplete="username"
          placeholder="e.g. rohan_bm@sfbms.in"
          leftIcon={<UserIcon size={18} />}
          value={identifier}
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: undefined }));
          }}
          error={errors.identifier}
        />

        <InputField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          isPassword
          leftIcon={<LockIcon size={18} />}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox label="Remember this device" checked={rememberDevice} onChange={setRememberDevice} />
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isSubmitting}
          rightIcon={<ArrowRightIcon size={16} />}
        >
          {isSubmitting ? 'Signing In...' : 'Sign In'}
        </Button>
      </form>
    </AuthSplitShell>
  );
}
