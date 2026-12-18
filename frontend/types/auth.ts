export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'LOCKED';

export interface AuthUserProfile {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  roles: string[];
  permissions: string[];
  branchIds: string[];
}

export interface AuthSessionItem {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  expiresAtLabel: string;
  isCurrent: boolean;
  deviceType: 'desktop' | 'terminal' | 'mobile';
}

export interface ToastNotice {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: unknown;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  user: Omit<AuthUserProfile, 'phone'> & { phone?: string | null };
}

export interface RegisterRequest {
  username: string;
  email: string;
  phone?: string;
  password: string;
}

export interface RegisterResponseData {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  created_at: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponseData {
  accessToken: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponseData {
  message: string;
  resetToken?: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}

export interface MessageResponseData {
  message: string;
}

export interface LogoutRequest {
  refreshToken: string;
}
