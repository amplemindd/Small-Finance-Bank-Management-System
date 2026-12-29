'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SuperAdminShell } from '@/components/rbac/super-admin/SuperAdminShell';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { rbacService } from '@/services/rbacService';
import { extractApiError, formatActionLabel, formatDateTime, formatEntityLabel, formatEnumLabel, formatReferenceId } from '@/utils/superAdminHelpers';

interface FeedItem {
  id: string;
  title: string;
  message: string;
  timestamp: string | null;
  category: 'APPROVAL' | 'SECURITY' | 'RBAC' | 'SYSTEM';
  href: string;
}

type FilterTab = 'ALL' | 'APPROVAL' | 'SECURITY' | 'RBAC';

export default function SuperAdminNotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [tab, setTab] = useState<FilterTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [approvalsRes, auditsRes] = await Promise.all([
        rbacService.listApprovals({ status: 'PENDING', page: 1, limit: 20 }),
        rbacService.listAuditLogs({ page: 1, limit: 20 }),
      ]);

      const approvalAlerts: FeedItem[] = (approvalsRes.items ?? []).map((a) => ({
        id: `appr-${a.id}`,
        title: `Pending Approval · ${formatActionLabel(a.action)} (${formatEntityLabel(a.entity_type)})`,
        message: `Requested by ${a.users_approval_requests_requested_byTousers?.username ?? 'User'} · Reference ${formatReferenceId(a.id, 'APR')}`,
        timestamp: a.requested_at,
        category: 'APPROVAL',
        href: '/super-admin/operations/pending-approvals',
      }));

      const auditAlerts: FeedItem[] = (auditsRes.items ?? []).map((l) => {
        const isSecurity =
          l.action.includes('LOGIN') ||
          l.action.includes('PASSWORD') ||
          l.action.includes('LOGOUT') ||
          l.action.includes('FAIL');
        const isRbac = l.action.includes('ROLE') || l.action.includes('USER');
        return {
          id: `aud-${l.id}`,
          title: formatActionLabel(l.action),
          message: `Actor: ${l.users?.username ?? 'System'} · Module: ${formatEntityLabel(l.entity_type)} · IP: ${l.ip_address ?? '—'}`,
          timestamp: l.created_at,
          category: isSecurity ? 'SECURITY' : isRbac ? 'RBAC' : 'SYSTEM',
          href: '/super-admin/operations/audit-logs',
        };
      });

      setItems([...approvalAlerts, ...auditAlerts]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load alerts feed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadFeed();
    });
    return () => {
      active = false;
    };
  }, [loadFeed]);

  const filtered = useMemo(() => {
    if (tab === 'ALL') return items;
    return items.filter((i) => i.category === tab);
  }, [items, tab]);

  return (
    <SuperAdminShell
      breadcrumb="System · Notifications"
      title="System — Alerts & Notifications"
      subtitle="Recent alerts compiled from pending approvals and audit activity."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/system/security')}>
            Security Settings
          </Button>
          <Button variant="primary" size="sm" disabled={loading} onClick={() => void loadFeed()}>
            {loading ? 'Refreshing...' : 'Refresh Feed'}
          </Button>
        </>
      }
    >
      {error ? <AlertBanner tone="danger" title="Failed to Load Alerts" message={error} /> : null}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL' as const, label: `All (${items.length})` },
          { key: 'APPROVAL' as const, label: `Pending Approvals (${items.filter((i) => i.category === 'APPROVAL').length})` },
          { key: 'SECURITY' as const, label: `Security Events (${items.filter((i) => i.category === 'SECURITY').length})` },
          { key: 'RBAC' as const, label: `RBAC / Users (${items.filter((i) => i.category === 'RBAC').length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              tab === t.key
                ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="shadow-card flex flex-col divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-white px-5">
        {loading ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Loading live alerts...</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64748B]">No alerts match the selected category.</div>
        ) : (
          filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => router.push(n.href)}
              className="flex w-full flex-wrap items-center justify-between gap-4 py-4 text-left hover:bg-[#F8FAFC]/60 cursor-pointer"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className="text-sm font-semibold text-[#0F172A]">{n.title}</h3>
                <p className="text-xs text-[#64748B]">
                  {n.message} · <span className="font-mono-code font-medium">{formatDateTime(n.timestamp)}</span>
                </p>
              </div>
              <Badge
                tone={
                  n.category === 'SECURITY'
                    ? 'danger'
                    : n.category === 'APPROVAL'
                    ? 'warning'
                    : 'primary'
                }
              >
                {formatEnumLabel(n.category)}
              </Badge>
            </button>
          ))
        )}
      </section>
    </SuperAdminShell>
  );
}
