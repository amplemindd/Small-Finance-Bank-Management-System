import axios from 'axios';
import type { ApiSuccessResponse } from '@/types/auth';
import type {
  ApiApprovalRequest,
  ApiAuditLog,
  ApiBranch,
  ApiDepartment,
  ApiEmployee,
  ApiOutlet,
  ApiPaginatedData,
  ApiPermission,
  ApiRole,
  ApiSystemParameter,
  ApiUser,
  ApprovalQuery,
  AuditLogQuery,
  CreateApprovalPayload,
  CreateBranchPayload,
  CreateDepartmentPayload,
  CreateEmployeePayload,
  CreateOutletPayload,
  CreateRolePayload,
  CreateSystemParameterPayload,
  CreateUserPayload,
  EmployeeStatusValue,
  UpdateBranchPayload,
  UpdateEmployeePayload,
  UpdateOutletPayload,
  UpdateRolePayload,
  UpdateSystemParameterPayload,
  UpdateUserPayload,
} from '@/types/superAdmin';
import { apiClient, getApiErrorMessage } from '@/utils/apiClient';
import { rbacApiClient, SERVER_ROOT_URL } from '@/utils/rbacApiClient';

export interface BackendRbacCheckResult {
  endpoint: string;
  authorized: boolean;
  message: string;
  statusCode: number;
}

async function checkAuthRbacEndpoint(path: string): Promise<BackendRbacCheckResult> {
  try {
    const response = await apiClient.get<{ success: boolean; message: string }>(path);
    return {
      endpoint: `/api/v1/auth${path}`,
      authorized: Boolean(response.data?.success),
      message: response.data?.message || 'Access verified by backend',
      statusCode: response.status,
    };
  } catch (error) {
    return {
      endpoint: `/api/v1/auth${path}`,
      authorized: false,
      message: getApiErrorMessage(error, 'Backend verification check failed'),
      statusCode:
        axios.isAxiosError(error) && error.response ? error.response.status : 0,
    };
  }
}

export const rbacService = {
  // ── Non-Core Health & QA Probes ─────────────────────────────
  // NOTE: Excluded from the 47 Core Frontend APIs in `Phase 1 All API(1).xlsx`.
  // `/health` and `/` exist separately in `backend/src/app.js` (used only by Operational Monitoring).
  // `/api/v1/auth/{super-admin-only,branch-management,audit-logs-access}` are QA-only probe routes
  // and are not called by the active Super Admin UI.
  async checkApiHealth(): Promise<{ healthy: boolean; message: string; latencyMs: number }> {
    const start = performance.now();
    try {
      const res = await axios.get<ApiSuccessResponse<{ status: string }>>(
        `${SERVER_ROOT_URL}/health`,
        { timeout: 30000 }
      );
      return {
        healthy: Boolean(res.data?.success),
        message: res.data?.message || 'SFBMS API is running',
        latencyMs: Math.round(performance.now() - start),
      };
    } catch (error) {
      return {
        healthy: false,
        message: getApiErrorMessage(error, 'Health endpoint unreachable'),
        latencyMs: Math.round(performance.now() - start),
      };
    }
  },

  async checkRootApi(): Promise<{ healthy: boolean; message: string; latencyMs: number }> {
    const start = performance.now();
    try {
      const res = await axios.get<ApiSuccessResponse<{ status: string }>>(
        `${SERVER_ROOT_URL}/`,
        { timeout: 30000 }
      );
      return {
        healthy: Boolean(res.data?.success),
        message: res.data?.message || 'Small Finance Bank API is running',
        latencyMs: Math.round(performance.now() - start),
      };
    } catch (error) {
      return {
        healthy: false,
        message: getApiErrorMessage(error, 'Root endpoint unreachable'),
        latencyMs: Math.round(performance.now() - start),
      };
    }
  },

  verifySuperAdminRoute: () => checkAuthRbacEndpoint('/super-admin-only'),
  verifyBranchManageRoute: () => checkAuthRbacEndpoint('/branch-management'),
  verifyAuditViewRoute: () => checkAuthRbacEndpoint('/audit-logs-access'),

  // ── Permissions (GET /api/v1/permissions) ───────────────────
  async listPermissions(): Promise<ApiPermission[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiPermission[]>>('/permissions');
    return res.data.data ?? [];
  },

  // ── Roles (/api/v1/roles) ───────────────────────────────────
  async listRoles(): Promise<ApiRole[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiRole[]>>('/roles');
    return res.data.data ?? [];
  },

  async createRole(payload: CreateRolePayload): Promise<ApiRole> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiRole>>('/roles', payload);
    return res.data.data;
  },

  async updateRole(id: string, payload: UpdateRolePayload): Promise<ApiRole> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiRole>>(`/roles/${id}`, payload);
    return res.data.data;
  },

  async assignRolePermissions(id: string, permissionIds: string[]): Promise<ApiRole> {
    const res = await rbacApiClient.put<ApiSuccessResponse<ApiRole>>(
      `/roles/${id}/permissions`,
      { permission_ids: permissionIds }
    );
    return res.data.data;
  },

  // ── Users (/api/v1/users) ───────────────────────────────────
  async listUsers(): Promise<ApiUser[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiUser[]>>('/users');
    return res.data.data ?? [];
  },

  async getUserById(id: string): Promise<ApiUser> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiUser>>(`/users/${id}`);
    return res.data.data;
  },

  async createUser(payload: CreateUserPayload): Promise<ApiUser> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiUser>>('/users', payload);
    return res.data.data;
  },

  async updateUser(id: string, payload: UpdateUserPayload): Promise<ApiUser> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiUser>>(`/users/${id}`, payload);
    return res.data.data;
  },

  async updateUserStatus(id: string, status: 'ACTIVE' | 'INACTIVE'): Promise<ApiUser> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiUser>>(
      `/users/${id}/status`,
      { status }
    );
    return res.data.data;
  },

  async assignUserRoles(id: string, roleIds: string[]): Promise<ApiUser> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiUser>>(
      `/users/${id}/roles`,
      { role_ids: roleIds }
    );
    return res.data.data;
  },

  // ── Branches (/api/v1/branches) ─────────────────────────────
  async listBranches(params?: { status?: string; search?: string }): Promise<ApiBranch[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiBranch[]>>('/branches', { params });
    return res.data.data ?? [];
  },

  async getBranchById(id: string): Promise<ApiBranch> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiBranch>>(`/branches/${id}`);
    return res.data.data;
  },

  async createBranch(payload: CreateBranchPayload): Promise<ApiBranch> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiBranch>>('/branches', payload);
    return res.data.data;
  },

  async updateBranch(id: string, payload: UpdateBranchPayload): Promise<ApiBranch> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiBranch>>(
      `/branches/${id}`,
      payload
    );
    return res.data.data;
  },

  async updateBranchStatus(id: string, status: 'ACTIVE' | 'INACTIVE'): Promise<ApiBranch> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiBranch>>(
      `/branches/${id}/status`,
      { status }
    );
    return res.data.data;
  },

  // ── Banking Outlets (/api/v1/outlets) ───────────────────────
  async listOutlets(params?: {
    branch_id?: string;
    status?: string;
    outlet_type?: string;
  }): Promise<ApiOutlet[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiOutlet[]>>('/outlets', { params });
    return res.data.data ?? [];
  },

  async getOutletById(id: string): Promise<ApiOutlet> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiOutlet>>(`/outlets/${id}`);
    return res.data.data;
  },

  async createOutlet(payload: CreateOutletPayload): Promise<ApiOutlet> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiOutlet>>('/outlets', payload);
    return res.data.data;
  },

  async updateOutlet(id: string, payload: UpdateOutletPayload): Promise<ApiOutlet> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiOutlet>>(
      `/outlets/${id}`,
      payload
    );
    return res.data.data;
  },

  // ── Departments (/api/v1/departments) ───────────────────────
  async listDepartments(): Promise<ApiDepartment[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiDepartment[]>>('/departments');
    return res.data.data ?? [];
  },

  async createDepartment(payload: CreateDepartmentPayload): Promise<ApiDepartment> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiDepartment>>(
      '/departments',
      payload
    );
    return res.data.data;
  },

  // ── Employees (/api/v1/employees) ───────────────────────────
  async listEmployees(params?: {
    branch_id?: string;
    department_id?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiPaginatedData<ApiEmployee>> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiPaginatedData<ApiEmployee>>>(
      '/employees',
      { params }
    );
    return res.data.data;
  },

  async getEmployeeById(id: string): Promise<ApiEmployee> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiEmployee>>(`/employees/${id}`);
    return res.data.data;
  },

  async createEmployee(payload: CreateEmployeePayload): Promise<ApiEmployee> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiEmployee>>('/employees', payload);
    return res.data.data;
  },

  async updateEmployee(id: string, payload: UpdateEmployeePayload): Promise<ApiEmployee> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiEmployee>>(
      `/employees/${id}`,
      payload
    );
    return res.data.data;
  },

  async updateEmployeeStatus(id: string, status: EmployeeStatusValue): Promise<ApiEmployee> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiEmployee>>(
      `/employees/${id}/status`,
      { status }
    );
    return res.data.data;
  },

  async assignEmployeeBranchAccess(id: string, branchId: string): Promise<unknown> {
    const res = await rbacApiClient.post<ApiSuccessResponse<unknown>>(
      `/employees/${id}/branch-access`,
      { branch_id: branchId }
    );
    return res.data.data;
  },

  // ── Audit Logs (/api/v1/audit-logs) ─────────────────────────
  async listAuditLogs(params?: AuditLogQuery): Promise<ApiPaginatedData<ApiAuditLog>> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiPaginatedData<ApiAuditLog>>>(
      '/audit-logs',
      { params }
    );
    return res.data.data;
  },

  async getAuditLogById(id: string): Promise<ApiAuditLog> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiAuditLog>>(`/audit-logs/${id}`);
    return res.data.data;
  },

  // ── Approvals (/api/v1/approvals) ───────────────────────────
  async listApprovals(params?: ApprovalQuery): Promise<ApiPaginatedData<ApiApprovalRequest>> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiPaginatedData<ApiApprovalRequest>>>(
      '/approvals',
      { params }
    );
    return res.data.data;
  },

  async getApprovalById(id: string): Promise<ApiApprovalRequest> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiApprovalRequest>>(`/approvals/${id}`);
    return res.data.data;
  },

  async createApproval(payload: CreateApprovalPayload): Promise<ApiApprovalRequest> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiApprovalRequest>>(
      '/approvals',
      payload
    );
    return res.data.data;
  },

  async approveRequest(id: string, decisionReason?: string): Promise<ApiApprovalRequest> {
    const body = decisionReason?.trim() ? { decision_reason: decisionReason.trim() } : {};
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiApprovalRequest>>(
      `/approvals/${id}/approve`,
      body
    );
    return res.data.data;
  },

  async rejectRequest(id: string, decisionReason: string): Promise<ApiApprovalRequest> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiApprovalRequest>>(
      `/approvals/${id}/reject`,
      { decision_reason: decisionReason.trim() }
    );
    return res.data.data;
  },

  // ── System Parameters (/api/v1/system-parameters) ───────────
  async listSystemParameters(params?: {
    parameter_key?: string;
    is_active?: 'true' | 'false';
  }): Promise<ApiSystemParameter[]> {
    const res = await rbacApiClient.get<ApiSuccessResponse<ApiSystemParameter[]>>(
      '/system-parameters',
      { params }
    );
    return res.data.data ?? [];
  },

  async createSystemParameter(
    payload: CreateSystemParameterPayload
  ): Promise<ApiSystemParameter> {
    const res = await rbacApiClient.post<ApiSuccessResponse<ApiSystemParameter>>(
      '/system-parameters',
      payload
    );
    return res.data.data;
  },

  async updateSystemParameter(
    id: string,
    payload: UpdateSystemParameterPayload
  ): Promise<ApiSystemParameter> {
    const res = await rbacApiClient.patch<ApiSuccessResponse<ApiSystemParameter>>(
      `/system-parameters/${id}`,
      payload
    );
    return res.data.data;
  },
};
