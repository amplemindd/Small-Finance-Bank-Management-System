import type {
  ApiSuccessResponse,
  AuthUserProfile,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponseData,
  LoginRequest,
  LoginResponseData,
  LogoutRequest,
  MessageResponseData,
  RefreshTokenRequest,
  RefreshTokenResponseData,
  RegisterRequest,
  RegisterResponseData,
  ResetPasswordRequest,
} from '@/types/auth';
import { apiClient } from '@/utils/apiClient';

export const authService = {
  async login(payload: LoginRequest): Promise<ApiSuccessResponse<LoginResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>('/login', payload);
    return response.data;
  },

  async getMe(): Promise<ApiSuccessResponse<AuthUserProfile>> {
    const response = await apiClient.get<ApiSuccessResponse<AuthUserProfile>>('/me');
    return response.data;
  },

  async registerUser(payload: RegisterRequest): Promise<ApiSuccessResponse<RegisterResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<RegisterResponseData>>(
      '/register',
      payload
    );
    return response.data;
  },

  async refreshToken(
    payload: RefreshTokenRequest
  ): Promise<ApiSuccessResponse<RefreshTokenResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<RefreshTokenResponseData>>(
      '/refresh',
      payload
    );
    return response.data;
  },

  async changePassword(
    payload: ChangePasswordRequest
  ): Promise<ApiSuccessResponse<MessageResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<MessageResponseData>>(
      '/change-password',
      payload
    );
    return response.data;
  },

  async forgotPassword(
    payload: ForgotPasswordRequest
  ): Promise<ApiSuccessResponse<ForgotPasswordResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<ForgotPasswordResponseData>>(
      '/forgot-password',
      payload
    );
    return response.data;
  },

  async resetPassword(
    payload: ResetPasswordRequest
  ): Promise<ApiSuccessResponse<MessageResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<MessageResponseData>>(
      '/reset-password',
      payload
    );
    return response.data;
  },

  async logout(payload: LogoutRequest): Promise<ApiSuccessResponse<MessageResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<MessageResponseData>>(
      '/logout',
      payload
    );
    return response.data;
  },

  async logoutAll(): Promise<ApiSuccessResponse<MessageResponseData>> {
    const response = await apiClient.post<ApiSuccessResponse<MessageResponseData>>('/logout-all');
    return response.data;
  },
};
