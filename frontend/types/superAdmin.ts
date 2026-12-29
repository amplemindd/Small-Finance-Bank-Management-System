export type SuperAdminStatusTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiPaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

// ── Permissions & Roles ─────────────────────────────────────────
export interface ApiPermission {
  id: string;
  permission_code: string;
  permission_name: string;
  module_name: string;
  description: string | null;
}

export interface ApiRolePermissionLink {
  role_id: string;
  permission_id: string;
  permissions: {
    id: string;
    permission_code: string;
    permission_name?: string;
    module_name: string;
    description: string | null;
  };
}

export interface ApiRole {
  id: string;
  role_code: string;
  role_name: string;
  description: string | null;
  is_system_role: boolean | null;
  status: string | null;
  role_permissions?: ApiRolePermissionLink[];
}

export interface CreateRolePayload {
  role_code: string;
  role_name: string;
  description?: string | null;
}

export interface UpdateRolePayload {
  role_name?: string;
  description?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

// ── Users ───────────────────────────────────────────────────────
export interface ApiUserRoleLink {
  user_id?: string;
  role_id?: string;
  roles: {
    id: string;
    role_code: string;
    role_name: string;
  };
}

export interface ApiUserBranchLink {
  user_id?: string;
  branch_id?: string;
  branches: {
    id: string;
    branch_code: string;
    branch_name: string;
  };
}

export interface ApiUser {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'LOCKED' | string;
  last_login_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  user_roles?: ApiUserRoleLink[];
  user_branch_access?: ApiUserBranchLink[];
}

export interface CreateUserPayload {
  username: string;
  email: string;
  phone?: string;
  password: string;
}

export interface UpdateUserPayload {
  email?: string;
  phone?: string | null;
}

// ── Branches ────────────────────────────────────────────────────
export interface ApiBranch {
  id: string;
  branch_code: string;
  branch_name: string;
  ifsc: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string | null;
  email: string | null;
  status: 'ACTIVE' | 'INACTIVE' | string;
  created_at?: string | null;
  updated_at?: string | null;
  _count?: {
    banking_outlets?: number;
    employees?: number;
  };
  banking_outlets?: ApiOutlet[];
}

export interface CreateBranchPayload {
  branch_code: string;
  branch_name: string;
  ifsc?: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone?: string | null;
  email?: string | null;
}

export interface UpdateBranchPayload {
  branch_name?: string;
  ifsc?: string | null;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string | null;
  email?: string | null;
}

// ── Banking Outlets ─────────────────────────────────────────────
export interface ApiOutlet {
  id: string;
  branch_id: string;
  outlet_code: string | null;
  outlet_name: string;
  outlet_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  rural_class: string | null;
  status: 'ACTIVE' | 'INACTIVE' | string | null;
  branches?: {
    id: string;
    branch_code: string;
    branch_name: string;
    city: string;
    state?: string;
  };
}

export interface CreateOutletPayload {
  branch_id: string;
  outlet_code: string;
  outlet_name: string;
  outlet_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  rural_class?: string | null;
}

export interface UpdateOutletPayload {
  branch_id?: string;
  outlet_name?: string;
  outlet_type?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  rural_class?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

// ── Departments ─────────────────────────────────────────────────
export interface ApiDepartment {
  id: string;
  department_code: string | null;
  department_name: string;
  description: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CreateDepartmentPayload {
  department_code: string;
  department_name: string;
  description?: string | null;
}

// ── Employees ───────────────────────────────────────────────────
export type EmployeeStatusValue = 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE' | 'TERMINATED';

export interface ApiEmployee {
  id: string;
  user_id: string | null;
  branch_id: string;
  department_id: string;
  employee_code: string | null;
  first_name: string;
  last_name: string;
  designation: string;
  joining_date: string;
  reporting_manager_id: string | null;
  status: EmployeeStatusValue | string | null;
  created_at?: string | null;
  updated_at?: string | null;
  users?: {
    id: string;
    username: string;
    email: string;
    phone: string | null;
    status: string;
  } | null;
  branches?: {
    id: string;
    branch_code: string;
    branch_name: string;
    city: string;
  } | null;
  departments?: {
    id: string;
    department_code: string | null;
    department_name: string;
  } | null;
}

export interface CreateEmployeePayload {
  user_id: string;
  branch_id: string;
  department_id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  designation: string;
  joining_date: string;
  reporting_manager_id?: string | null;
  status?: EmployeeStatusValue;
}

export interface UpdateEmployeePayload {
  branch_id?: string;
  department_id?: string;
  first_name?: string;
  last_name?: string;
  designation?: string;
  reporting_manager_id?: string | null;
}

// ── Audit Logs ──────────────────────────────────────────────────
export interface ApiAuditLog {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string | null;
  users?: {
    id: string;
    username: string;
    email: string;
  } | null;
}

export interface AuditLogQuery {
  actor_user_id?: string;
  entity_type?: string;
  entity_id?: string;
  action?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

// ── Approvals (Maker-Checker) ───────────────────────────────────
export type ApprovalStatusValue = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ApiApprovalRequest {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  requested_by: string;
  approved_by: string | null;
  status: ApprovalStatusValue | string;
  request_data: Record<string, unknown>;
  decision_reason: string | null;
  requested_at: string | null;
  decided_at: string | null;
  users_approval_requests_requested_byTousers?: {
    id: string;
    username: string;
    email: string;
  } | null;
  users_approval_requests_approved_byTousers?: {
    id: string;
    username: string;
    email: string;
  } | null;
}

export interface CreateApprovalPayload {
  entity_type: string;
  entity_id: string;
  action: string;
  request_data: Record<string, unknown>;
}

export interface ApprovalQuery {
  status?: ApprovalStatusValue;
  entity_type?: string;
  requested_by?: string;
  page?: number;
  limit?: number;
}

// ── System Parameters ───────────────────────────────────────────
export interface ApiSystemParameter {
  id: string;
  parameter_key: string;
  parameter_value: unknown;
  description: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean | null;
  updated_by: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CreateSystemParameterPayload {
  parameter_key: string;
  parameter_value: unknown;
  description?: string;
  effective_from?: string;
  effective_to?: string | null;
  is_active?: boolean;
}

export interface UpdateSystemParameterPayload {
  parameter_value?: unknown;
  description?: string;
  effective_from?: string;
  effective_to?: string | null;
  is_active?: boolean;
}

// ── Legacy preview types retained for unused preview file compatibility ──
export type RoleCodeKey =
  | 'SUPER_ADMIN'
  | 'OPERATIONS_ADMIN'
  | 'BRANCH_MANAGER'
  | 'HR_ADMIN'
  | 'IT_ADMIN'
  | 'INTERNAL_AUDITOR';

export interface BranchRecord {
  id: string;
  branchCode: string;
  branchName: string;
  ifsc: string;
  cityState: string;
  zone: string;
  managerName: string;
  managerEmpId: string;
  outletsCount: number;
  staffCount: number;
  pendingCount: number;
  status: 'ACTIVE' | 'AUDIT' | 'INACTIVE';
}

export interface BankingOutletRecord {
  id: string;
  outletCode: string;
  outletName: string;
  outletType: 'BC_POINT' | 'CSP_CENTER' | 'ULTRA_SMALL';
  parentBranch: string;
  ruralClass: string;
  status: 'ACTIVE' | 'PENDING' | 'INACTIVE';
}

export interface DepartmentRecord {
  id: string;
  deptCode: string;
  departmentName: string;
  departmentLead: string;
  staffCount: number;
  sharePercent: number;
  branchesCovered: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface EmployeeRecord {
  id: string;
  empId: string;
  fullName: string;
  designation: string;
  email: string;
  phone: string;
  departmentCode: string;
  departmentName: string;
  branchCode: string;
  branchName: string;
  ifsc: string;
  reportingManager: string;
  joinedDate: string;
  supervisedOutlets: string;
  linkedUsername: string;
  linkedUserId: string;
  assignedRoles: string[];
  branchAccessScope: string;
  lastAuthenticated: string;
  status: 'ACTIVE' | 'TRANSFER_PENDING' | 'INACTIVE';
  transferHistory: {
    route: string;
    effectiveDate: string;
    status: 'APPROVED' | 'COMPLETED';
  }[];
}

export interface SystemUserRecord {
  id: string;
  username: string;
  email: string;
  employeeRef: string;
  primaryRole: string;
  roles: string[];
  branchScope: string;
  assignedBranches: string[];
  lastLogin: string;
  status: 'ACTIVE' | 'LOCKED' | 'INACTIVE';
  sessions: {
    id: string;
    device: string;
    ip: string;
    branch: string;
    expiresLabel: string;
    isCurrent: boolean;
  }[];
}

export interface RoleDefinitionRecord {
  roleCode: string;
  roleName: string;
  description: string;
  permissionCount: number;
  usersCount: number;
  type: 'SYSTEM' | 'READ-ONLY';
  status: 'ACTIVE' | 'INACTIVE';
}

export interface PermissionMatrixRow {
  permissionCode: string;
  permissionName: string;
  module: string;
  roles: Record<RoleCodeKey, boolean>;
}

export interface RoleAssignmentLogRecord {
  assignmentId: string;
  username: string;
  roleAssigned: string;
  branchScope: string;
  assignedBy: string;
  date: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface ApprovalRequestRecord {
  reqId: string;
  entityType: string;
  action: string;
  title: string;
  summary: string;
  requestedBy: string;
  branch: string;
  submittedAt: string;
  priority: 'HIGH' | 'NORMAL' | 'SECURITY' | 'CONFIG' | 'TRANSFER';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  payloadDetails: { label: string; value: string }[];
  defaultComment: string;
}

export interface StaffTransferRecord {
  transferId: string;
  employee: string;
  fromBranch: string;
  toBranch: string;
  effectiveDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface OperationalMonitorRecord {
  branch: string;
  activeTerminals: string;
  activeSessions: number;
  pendingQueue: number;
  lastHeartbeat: string;
  securityFlag: string;
  health: 'HEALTHY' | 'ALERT' | 'INACTIVE';
}

export interface AuditLogRecord {
  logId: string;
  timestamp: string;
  actor: string;
  action: string;
  entityTypeId: string;
  ipAddress: string;
  result: 'LOGGED' | 'ALERT';
}

export interface SystemParameterRecord {
  key: string;
  value: string;
  effectiveFrom: string;
  description: string;
  status: 'ACTIVE' | 'DRAFT';
}

export interface AdminNotificationRecord {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  category: 'SECURITY' | 'APPROVAL' | 'TRANSFER' | 'RBAC' | 'SYSTEM';
  unread: boolean;
}

export interface GlobalLoginActivityRecord {
  sessionId: string;
  username: string;
  deviceTerminal: string;
  ipAddress: string;
  expiresOrTime: string;
  status: 'ACTIVE' | 'FAILED ×3' | 'REVOKED';
  branchCode: string;
}

export interface ServerDiagnosticLogRecord {
  timestamp: string;
  service: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  correlationId: string;
}

export interface SystemActivityEventRecord {
  eventId: string;
  timestamp: string;
  actor: string;
  module: string;
  summary: string;
  severity: 'INFO' | 'WARNING' | 'SUCCESS';
}

export interface RegionalZoneStatRecord {
  zone: string;
  branches: number;
  outlets: number;
  employees: number;
  activeUsers: number;
  avgSla: string;
  health: 'OPTIMAL' | 'REVIEW SLA';
}
