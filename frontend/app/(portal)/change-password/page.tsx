'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, LockIcon } from '@/components/icons/BankingIcons';
import { PortalAuthGuard } from '@/components/portal/PortalAuthGuard';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InputField } from '@/components/ui/InputField';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/utils/apiClient';
import { evaluatePasswordPolicy, validatePasswordRequired } from '@/utils/validation';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, changePassword } = useAuth();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState<{ oldPassword?: string; newPassword?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const policy = evaluatePasswordPolicy(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const oldCheck = validatePasswordRequired(oldPassword, 'Old password');
    let newErr = policy.valid ? undefined : policy.error;

    if (!newErr && oldPassword && newPassword === oldPassword) {
      newErr = 'New password must be different from your old password.';
    }

    if (!oldCheck.valid || newErr) {
      setErrors({
        oldPassword: oldCheck.error,
        newPassword: newErr,
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await changePassword(oldPassword, newPassword);
      router.push('/login');
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Failed to change password. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PortalAuthGuard>
      <div className="flex flex-col gap-6">
        <Link
          href="/profile"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
      >
        <ArrowLeftIcon size={16} />
        <span>Back to My Profile</span>
      </Link>

      <div className="flex flex-1 items-center justify-center py-2">
        <section className="shadow-card flex w-full max-w-[520px] flex-col gap-[18px] rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-9">
          <Badge tone="primary">SECURITY SETTINGS</Badge>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
              Change Password
            </h1>
            <p className="text-sm leading-5 text-[#475569]">
              Update your account password for {user.username} to keep your banking access secure.
            </p>
          </div>

          {apiError ? (
            <AlertBanner tone="danger" title="Password Update Failed" message={apiError} />
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <InputField
              label="Old Password"
              name="oldPassword"
              autoComplete="current-password"
              placeholder="Enter your current password"
              isPassword
              leftIcon={<LockIcon size={18} />}
              value={oldPassword}
              onChange={(e) => {
                setOldPassword(e.target.value);
                if (errors.oldPassword) setErrors((prev) => ({ ...prev, oldPassword: undefined }));
              }}
              error={errors.oldPassword}
            />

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
              tone="info"
              title="Session Revocation Notice"
              message="Updating your password revokes all active sessions and redirects to Login."
            />

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                variant="outline"
                fullWidth
                disabled={isSubmitting}
                onClick={() => router.push('/profile')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={isSubmitting}
                rightIcon={<ArrowRightIcon size={16} />}
              >
                {isSubmitting ? 'Updating Password...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
    </PortalAuthGuard>
  );
}
