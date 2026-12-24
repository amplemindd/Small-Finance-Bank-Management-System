'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOutIcon } from '@/components/icons/BankingIcons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export function LogoutDialog() {
  const router = useRouter();
  const {
    logoutDialogOpen,
    logoutScope,
    sessions,
    setLogoutScope,
    closeLogoutDialog,
    confirmLogout,
  } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!logoutDialogOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        closeLogoutDialog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [logoutDialogOpen, isSubmitting, closeLogoutDialog]);

  if (!logoutDialogOpen) return null;

  const currentSession = sessions.find((s) => s.isCurrent);
  const scopeBadge = logoutScope === 'all' ? 'ALL DEVICES' : 'SIGN OUT';

  const handleConfirmLogout = async () => {
    setIsSubmitting(true);
    try {
      await confirmLogout(logoutScope);
      router.push('/login');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
    >
      <div className="shadow-card flex w-full max-w-[460px] flex-col gap-[18px] rounded-2xl border border-[#E2E8F0] bg-white p-7">
        {/* Top Icon + Endpoint Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]">
            <LogOutIcon size={20} />
          </div>
          <Badge tone="danger">{scopeBadge}</Badge>
        </div>

        {/* Copy */}
        <div className="flex flex-col gap-1.5">
          <h2 id="logout-dialog-title" className="text-[22px] font-bold leading-[30px] tracking-[-0.3px] text-[#0F172A]">
            Confirm Logout
          </h2>
          <p className="text-sm leading-5 text-[#475569]">
            Are you sure you want to log out of your SFBMS session? Choose whether to revoke only this session or all
            active sessions.
          </p>
        </div>

        {/* Scope Selector Options */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setLogoutScope('current')}
            className={`flex w-full flex-col gap-0.5 rounded-lg px-3.5 py-3 text-left transition-colors cursor-pointer ${
              logoutScope === 'current'
                ? 'border-[1.5px] border-[#2563EB] bg-[#EFF6FF]'
                : 'border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
            }`}
          >
            <span
              className={`text-sm font-medium leading-5 ${
                logoutScope === 'current' ? 'text-[#2563EB]' : 'text-[#0F172A]'
              }`}
            >
              Revoke current session only (Recommended)
            </span>
            <span className="text-xs leading-4 text-[#475569]">
              Current browser · {currentSession?.deviceInfo ?? 'Current Browser'} (
              {currentSession?.ipAddress ?? 'Current Device'})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLogoutScope('all')}
            className={`flex w-full flex-col gap-0.5 rounded-lg px-3.5 py-3 text-left transition-colors cursor-pointer ${
              logoutScope === 'all'
                ? 'border-[1.5px] border-[#2563EB] bg-[#EFF6FF]'
                : 'border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]'
            }`}
          >
            <span
              className={`text-sm font-medium leading-5 ${
                logoutScope === 'all' ? 'text-[#2563EB]' : 'text-[#0F172A]'
              }`}
            >
              Revoke all active sessions ({sessions.length} {sessions.length === 1 ? 'device' : 'devices'})
            </span>
            <span className="text-xs leading-4 text-[#64748B]">
              Ends active banking sessions across all signed-in devices
            </span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button variant="outline" fullWidth disabled={isSubmitting} onClick={closeLogoutDialog}>
            Cancel
          </Button>
          <Button
            variant="danger-solid"
            fullWidth
            disabled={isSubmitting}
            rightIcon={<LogOutIcon size={16} />}
            onClick={handleConfirmLogout}
          >
            {isSubmitting ? 'Logging Out...' : 'Confirm Logout'}
          </Button>
        </div>
      </div>
    </div>
  );
}
