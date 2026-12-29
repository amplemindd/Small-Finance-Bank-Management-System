import axios from 'axios';
import { getApiErrorMessage } from '@/utils/apiClient';

const ACRONYMS = new Set([
  'id',
  'ifsc',
  'ip',
  'uuid',
  'url',
  'api',
  'sla',
  'ttl',
  'urc',
  'rbi',
  'kyc',
  'bc',
  'csp',
  'atm',
  'otp',
  'mfa',
]);

const ENTITY_LABELS: Record<string, string> = {
  auth_sessions: 'Authentication Sessions',
  audit_logs: 'Audit Logs',
  system_parameters: 'System Parameters',
  system_parameter: 'System Parameters',
  approval_requests: 'Approval Requests',
  banking_outlets: 'Banking Outlets',
  role_permissions: 'Role Permissions',
  user_roles: 'User Roles',
  user_branch_access: 'Branch Access',
  users: 'Users',
  user: 'Users',
  roles: 'Roles',
  role: 'Roles',
  permissions: 'Permissions',
  permission: 'Permissions',
  branches: 'Branches',
  branch: 'Branches',
  employees: 'Employees',
  employee: 'Employees',
  departments: 'Departments',
  department: 'Departments',
};

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'Login Success',
  LOGIN_FAILED: 'Login Failed',
  LOGOUT: 'Logout',
  LOGOUT_ALL: 'Logout All Sessions',
  PASSWORD_CHANGED: 'Password Changed',
  PASSWORD_RESET: 'Password Reset',
  USER_ROLES_ASSIGNED: 'User Roles Assigned',
  UPDATE_STATUS: 'Update Status',
  TRANSFER_BRANCH: 'Transfer Branch',
  BRANCH_VIEW: 'View Branches',
  BRANCH_MANAGE: 'Manage Branches',
  OUTLET_MANAGE: 'Manage Banking Outlets',
  DEPARTMENT_MANAGE: 'Manage Departments',
  EMPLOYEE_VIEW: 'View Employees',
  EMPLOYEE_MANAGE: 'Manage Employees',
  USER_VIEW: 'View Users',
  USER_CREATE: 'Create Users',
  USER_UPDATE: 'Update Users',
  ROLE_MANAGE: 'Manage Roles',
  AUDIT_VIEW: 'View Audit Logs',
  APPROVAL_VIEW: 'View Approvals',
  APPROVAL_DECIDE: 'Approve & Reject Requests',
  SYSTEM_CONFIG_MANAGE: 'Manage System Configuration',
};

const PERMISSION_VERB_FIRST: Record<string, string> = {
  VIEW: 'View',
  MANAGE: 'Manage',
  CREATE: 'Create',
  UPDATE: 'Update',
  EDIT: 'Edit',
  DELETE: 'Delete',
  ASSIGN: 'Assign',
  APPROVE: 'Approve',
  REJECT: 'Reject',
  DECIDE: 'Decide',
  EXPORT: 'Export',
};

const ENUM_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  OPERATIONS_ADMIN: 'Operations Admin',
  BRANCH_MANAGER: 'Branch Manager',
  HR_ADMIN: 'HR Admin',
  IT_ADMIN: 'IT Admin',
  INTERNAL_AUDITOR: 'Internal Auditor',
  MICRO_ATM: 'Micro ATM',
  BC_POINT: 'BC Point',
  CSP_CENTER: 'CSP Center',
  ULTRA_SMALL: 'Ultra Small',
  URBAN: 'Urban',
  SEMI_URBAN: 'Semi-Urban',
  RURAL: 'Rural',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  ON_LEAVE: 'On Leave',
  TERMINATED: 'Terminated',
  LOCKED: 'Locked',
  SUSPENDED: 'Suspended',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
  AUDIT: 'Audit',
  OPTIMAL: 'Optimal',
  PARTIAL: 'Partial',
  HEALTHY: 'Healthy',
  OFFLINE: 'Offline',
  CHECKING: 'Checking',
  WARNING: 'Warning',
  INFO: 'Info',
  ERROR: 'Error',
  SYSTEM: 'System',
  SECURITY: 'Security',
  APPROVAL: 'Approval',
  RBAC: 'Access Control',
};

export function isUuid(value?: string | null): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

/**
 * Formats an internal UUID into a compact human-friendly reference code for tables/cards.
 * Never use the returned value for API calls — always retain the original ID internally.
 */
export function formatReferenceId(id?: string | null, prefix = 'REF'): string {
  if (!id) return '—';
  const trimmed = id.trim();
  if (isUuid(trimmed)) {
    return `${prefix}-${trimmed.slice(0, 8).toUpperCase()}`;
  }
  return trimmed;
}

/**
 * Converts snake_case, UPPER_SNAKE_CASE, kebab-case, or camelCase identifiers into
 * professional Title Case while preserving common banking/technical acronyms.
 */
export function formatTechnicalLabel(raw?: string | null): string {
  if (!raw) return '—';
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function formatEntityLabel(raw?: string | null): string {
  if (!raw) return '—';
  const mapped = ENTITY_LABELS[raw.trim().toLowerCase()];
  return mapped ?? formatTechnicalLabel(raw);
}

export function formatActionLabel(raw?: string | null): string {
  if (!raw) return '—';
  const upper = raw.trim().toUpperCase();
  const mapped = ACTION_LABELS[upper];
  return mapped ?? formatTechnicalLabel(raw);
}

export function formatEnumLabel(raw?: string | null): string {
  if (!raw) return '—';
  const upper = raw.trim().toUpperCase();
  const mapped = ENUM_LABELS[upper];
  return mapped ?? formatTechnicalLabel(raw);
}

/**
 * Formats permission codes (e.g. USER_VIEW -> View Users, ROLE_MANAGE -> Manage Roles)
 * cleanly for banking administrators.
 */
export function formatPermissionLabel(raw?: string | null): string {
  if (!raw) return '—';
  const upper = raw.trim().toUpperCase();
  if (ACTION_LABELS[upper]) return ACTION_LABELS[upper];

  const parts = upper.split('_').filter(Boolean);
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    const verb = PERMISSION_VERB_FIRST[last];
    if (verb) {
      const subject = formatTechnicalLabel(parts.slice(0, -1).join('_'));
      return `${verb} ${subject}`;
    }
  }
  return formatTechnicalLabel(raw);
}

/**
 * Formats a singular or plural count label (e.g. 1 Parameter vs 3 Parameters).
 */
export function formatCount(count: number, singular: string, plural?: string): string {
  const unit = count === 1 ? singular : plural ?? `${singular}s`;
  return `${count} ${unit}`;
}

/**
 * Renders structured JSON parameter values in readable banking phrasing while preserving underlying data.
 */
export function formatParameterValueSummary(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Enabled' : 'Disabled';
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    if (value.length === 0) return 'None configured';
    return value.map((item) => formatParameterValueSummary(item)).join(', ');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return 'Empty configuration';
    return entries
      .map(([k, v]) => `${formatTechnicalLabel(k)}: ${formatParameterValueSummary(v)}`)
      .join(' · ');
  }
  return String(value);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateOnly(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

/**
 * Extracts detailed Zod field errors from backend `validate.js` responses when available.
 */
export function extractApiError(error: unknown, fallback = 'Operation failed. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Array<{ field?: string; message?: string }> }
      | undefined;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      const details = data.errors
        .map((e) => (e.field ? `${e.field.replace(/^body\./, '')}: ${e.message}` : e.message))
        .filter(Boolean)
        .join(' · ');
      if (details) return `${data.message || 'Validation failed'} — ${details}`;
    }
  }
  return getApiErrorMessage(error, fallback);
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: unknown[][]
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
