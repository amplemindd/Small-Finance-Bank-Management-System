import React from 'react';
import { MonitorIcon, SmartphoneIcon } from '@/components/icons/BankingIcons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { AuthSessionItem } from '@/types/auth';

export interface SessionRowProps {
  session: AuthSessionItem;
  onRevoke?: (sessionId: string) => void;
}

export function SessionRow({ session, onRevoke }: SessionRowProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3.5 rounded-lg border border-[#E2E8F0] px-4 py-3.5 ${
        session.isCurrent ? 'bg-[#F8FAFC]' : 'bg-white'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]">
          {session.deviceType === 'desktop' ? <MonitorIcon size={18} /> : <SmartphoneIcon size={18} />}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-medium leading-5 text-[#0F172A]">{session.deviceInfo}</span>
          <span className="font-mono-code truncate text-xs leading-[18px] text-[#64748B]">
            IP {session.ipAddress} · {session.expiresAtLabel}
          </span>
        </div>
      </div>

      {session.isCurrent ? (
        <Badge tone="success">Current Session</Badge>
      ) : (
        <Button
          variant="danger-outline"
          size="sm"
          onClick={() => onRevoke?.(session.id)}
        >
          Revoke
        </Button>
      )}
    </div>
  );
}
