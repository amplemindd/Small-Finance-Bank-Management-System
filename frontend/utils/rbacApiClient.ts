import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorResponse } from '@/types/auth';
import {
  API_BASE_URL,
  ensureFreshAccessToken,
  notifyAuthFailure,
} from '@/utils/apiClient';
import { getAccessToken } from '@/utils/tokenStorage';

/**
 * Root `/api/v1` base URL for Phase 1 RBAC & Admin module endpoints.
 * Derived cleanly from the existing Auth `API_BASE_URL` (`.../api/v1/auth`).
 */
export const RBAC_API_BASE_URL =
  process.env.NEXT_PUBLIC_RBAC_API_BASE_URL ||
  API_BASE_URL.replace(/\/auth\/?$/, '');

export const SERVER_ROOT_URL = RBAC_API_BASE_URL.replace(/\/api\/v1\/?$/, '');

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

type UnauthorizedCallback = (status: number, url?: string) => void;
const unauthorizedHandlers = new Set<UnauthorizedCallback>();

export function registerRbacUnauthorizedHandler(handler: UnauthorizedCallback): () => void {
  unauthorizedHandlers.add(handler);
  return () => {
    unauthorizedHandlers.delete(handler);
  };
}

/**
 * Shared RBAC Axios instance reusing existing tokenStorage and `apiClient`'s
 * single-source `ensureFreshAccessToken()` refresh lock (zero duplicate refresh logic).
 */
export const rbacApiClient = axios.create({
  baseURL: RBAC_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

rbacApiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

rbacApiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const newAccessToken = await ensureFreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return rbacApiClient(originalRequest);
      } catch (refreshError) {
        notifyAuthFailure();
        unauthorizedHandlers.forEach((handler) => handler(401, originalRequest.url));
        return Promise.reject(refreshError);
      }
    }

    if (status === 403) {
      unauthorizedHandlers.forEach((handler) => handler(403, originalRequest?.url));
    }

    return Promise.reject(error);
  }
);
