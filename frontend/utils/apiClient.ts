import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse, ApiSuccessResponse, RefreshTokenResponseData } from '@/types/auth';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  updateAccessToken,
} from '@/utils/tokenStorage';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://small-finance-bank-system-amplemind.onrender.com/api/v1/auth';

const PUBLIC_AUTH_PATHS = ['/login', '/refresh', '/forgot-password', '/reset-password'];

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

type AuthFailureHandler = () => void;
let authFailureHandler: AuthFailureHandler | null = null;
let refreshInFlight: Promise<string> | null = null;

export function registerAuthFailureHandler(handler: AuthFailureHandler): () => void {
  authFailureHandler = handler;
  return () => {
    if (authFailureHandler === handler) {
      authFailureHandler = null;
    }
  };
}

function isPublicAuthPath(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.endsWith(path) || url.includes(`${path}?`));
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (!isPublicAuthPath(config.url)) {
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

async function requestNewAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error('Refresh token is unavailable.');
  }

  const response = await axios.post<ApiSuccessResponse<RefreshTokenResponseData>>(
    `${API_BASE_URL}/refresh`,
    { refreshToken },
    {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    }
  );

  const newAccessToken = response.data?.data?.accessToken;
  if (!newAccessToken) {
    throw new Error('Invalid refresh token response.');
  }

  updateAccessToken(newAccessToken);
  return newAccessToken;
}

export async function ensureFreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = requestNewAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export function notifyAuthFailure(): void {
  clearTokens();
  authFailureHandler?.();
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthPath(originalRequest.url)
    ) {
      originalRequest._retry = true;

      try {
        const newAccessToken = await ensureFreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        notifyAuthFailure();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const apiMessage = error.response?.data?.message;
    if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
      return apiMessage;
    }
    if (!error.response) {
      return 'Unable to reach the authentication server. Please ensure the backend is running.';
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

