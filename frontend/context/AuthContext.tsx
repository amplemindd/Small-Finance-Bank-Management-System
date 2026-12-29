'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { authService } from '@/services/authService';
import type {
  AuthSessionItem,
  AuthUserProfile,
  RegisterRequest,
  RegisterResponseData,
  ToastNotice,
} from '@/types/auth';
import { registerAuthFailureHandler } from '@/utils/apiClient';
import {
  clearPendingResetState,
  clearTokens,
  getPendingResetState,
  getRefreshToken,
  getTokenExpiryLabel,
  hasStoredSession,
  setPendingResetState,
  setTokens,
} from '@/utils/tokenStorage';

export type LogoutScope = 'current' | 'all';

interface AuthContextValue {
  isHydrated: boolean;
  isAuthChecking: boolean;
  isAuthenticated: boolean;
  user: AuthUserProfile;
  sessions: AuthSessionItem[];
  internalResetToken: string | null;
  resetEmail: string | null;
  notice: ToastNotice | null;
  logoutDialogOpen: boolean;
  logoutScope: LogoutScope;
  openLogoutDialog: (scope?: LogoutScope) => void;
  closeLogoutDialog: () => void;
  setLogoutScope: (scope: LogoutScope) => void;
  clearNotice: () => void;
  login: (identifier: string, password: string, rememberDevice?: boolean) => Promise<AuthUserProfile>;
  refreshProfile: () => Promise<AuthUserProfile>;
  registerUser: (payload: RegisterRequest) => Promise<RegisterResponseData>;
  requestPasswordReset: (email: string) => Promise<{ message: string; hasResetToken: boolean }>;
  completePasswordReset: (resetToken: string, newPassword: string) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  confirmLogout: (scope: LogoutScope) => Promise<void>;
  hasRole: (role: string) => boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
}

const EMPTY_USER: AuthUserProfile = {
  id: '',
  username: '',
  email: '',
  phone: null,
  status: 'ACTIVE',
  roles: [],
  permissions: [],
  branchIds: [],
};

function buildCurrentSession(): AuthSessionItem {
  if (typeof window === 'undefined') {
    return {
      id: 'current-session',
      deviceInfo: 'Current Browser Session',
      ipAddress: 'Current Device',
      expiresAtLabel: 'Active session',
      isCurrent: true,
      deviceType: 'desktop',
    };
  }

  const ua = window.navigator.userAgent;
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  let os = 'Workstation';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return {
    id: 'current-session',
    deviceInfo: `${browser} · ${os}`,
    ipAddress: 'Current Device',
    expiresAtLabel: getTokenExpiryLabel(getRefreshToken()),
    isCurrent: true,
    deviceType: isMobile ? 'mobile' : 'desktop',
  };
}

const emptySubscribe = () => () => {};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUserProfile>(EMPTY_USER);
  const [resetStateOverride, setResetStateOverride] = useState<{
    resetToken: string | null;
    resetEmail: string | null;
  } | null>(null);
  const [notice, setNotice] = useState<ToastNotice | null>(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutScope, setLogoutScope] = useState<LogoutScope>('current');

  const clearNotice = useCallback(() => setNotice(null), []);

  const openLogoutDialog = useCallback((scope: LogoutScope = 'current') => {
    setLogoutScope(scope);
    setLogoutDialogOpen(true);
  }, []);

  const closeLogoutDialog = useCallback(() => {
    setLogoutDialogOpen(false);
  }, []);

  const resetAuthSessionState = useCallback((sessionExpiredNotice = false) => {
    clearTokens();
    setUser(EMPTY_USER);
    setIsAuthenticated(false);
    setLogoutDialogOpen(false);
    if (sessionExpiredNotice) {
      setNotice({
        id: String(Date.now()),
        tone: 'warning',
        title: 'Session Expired',
        message: 'Your authentication session has expired. Please sign in again.',
      });
    }
  }, []);

  useEffect(() => {
    const unregister = registerAuthFailureHandler(() => {
      resetAuthSessionState(true);
    });
    return unregister;
  }, [resetAuthSessionState]);

  useEffect(() => {
    if (!isHydrated) return;

    let cancelled = false;

    async function initializeSession() {
      if (!hasStoredSession()) {
        if (!cancelled) {
          setIsAuthenticated(false);
          setUser(EMPTY_USER);
          setIsAuthChecking(false);
        }
        return;
      }

      try {
        const res = await authService.getMe();
        if (!cancelled) {
          setUser({
            ...res.data,
            phone: res.data.phone ?? null,
            roles: res.data.roles ?? [],
            permissions: res.data.permissions ?? [],
            branchIds: res.data.branchIds ?? [],
          });
          setIsAuthenticated(true);
        }
      } catch {
        if (!cancelled) {
          clearTokens();
          setUser(EMPTY_USER);
          setIsAuthenticated(false);
        }
      } finally {
        if (!cancelled) {
          setIsAuthChecking(false);
        }
      }
    }

    void initializeSession();

    return () => {
      cancelled = true;
    };
  }, [isHydrated]);

  const refreshProfile = useCallback(async (): Promise<AuthUserProfile> => {
    const res = await authService.getMe();
    const profile: AuthUserProfile = {
      ...res.data,
      phone: res.data.phone ?? null,
      roles: res.data.roles ?? [],
      permissions: res.data.permissions ?? [],
      branchIds: res.data.branchIds ?? [],
    };
    setUser(profile);
    setIsAuthenticated(true);
    return profile;
  }, []);

  const login = useCallback(
    async (identifier: string, password: string, rememberDevice = true): Promise<AuthUserProfile> => {
      const loginRes = await authService.login({
        identifier: identifier.trim(),
        password,
      });

      const { accessToken, refreshToken, user: loginUser } = loginRes.data;
      setTokens(accessToken, refreshToken, rememberDevice);

      let profile: AuthUserProfile;
      try {
        const meRes = await authService.getMe();
        profile = {
          ...meRes.data,
          phone: meRes.data.phone ?? null,
          roles: meRes.data.roles ?? [],
          permissions: meRes.data.permissions ?? [],
          branchIds: meRes.data.branchIds ?? [],
        };
      } catch {
        profile = {
          ...loginUser,
          phone: loginUser.phone ?? null,
          roles: loginUser.roles ?? [],
          permissions: loginUser.permissions ?? [],
          branchIds: loginUser.branchIds ?? [],
        };
      }

      setUser(profile);
      setIsAuthenticated(true);
      setIsAuthChecking(false);
      setNotice(null);
      return profile;
    },
    []
  );

  const registerUser = useCallback(
    async (payload: RegisterRequest): Promise<RegisterResponseData> => {
      if (!user.permissions.includes('USER_CREATE')) {
        throw new Error('Insufficient permissions: USER_CREATE permission is required.');
      }
      const res = await authService.registerUser(payload);
      return res.data;
    },
    [user.permissions]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ message: string; hasResetToken: boolean }> => {
      const trimmedEmail = email.trim();
      const res = await authService.forgotPassword({ email: trimmedEmail });
      const token = res.data?.resetToken ?? null;
      const message = res.data?.message || res.message;

      if (token) {
        setPendingResetState(token, trimmedEmail);
        setResetStateOverride({ resetToken: token, resetEmail: trimmedEmail });
      } else {
        clearPendingResetState();
        setResetStateOverride({ resetToken: null, resetEmail: trimmedEmail });
      }

      return {
        message,
        hasResetToken: Boolean(token),
      };
    },
    []
  );

  const completePasswordReset = useCallback(
    async (resetToken: string, newPassword: string) => {
      const res = await authService.resetPassword({ resetToken, newPassword });
      clearPendingResetState();
      clearTokens();
      setResetStateOverride({ resetToken: null, resetEmail: null });
      setUser(EMPTY_USER);
      setIsAuthenticated(false);
      setNotice({
        id: String(Date.now()),
        tone: 'success',
        title: 'Password Reset Successful',
        message:
          res.data?.message ||
          res.message ||
          'Your password has been updated. Please sign in with your new password.',
      });
    },
    []
  );

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    const res = await authService.changePassword({ oldPassword, newPassword });
    clearTokens();
    setUser(EMPTY_USER);
    setIsAuthenticated(false);
    setNotice({
      id: String(Date.now()),
      tone: 'success',
      title: 'Password Changed Successfully',
      message:
        res.data?.message ||
        res.message ||
        'All active sessions have been revoked. Please sign in again with your new password.',
    });
  }, []);

  const confirmLogout = useCallback(async (scope: LogoutScope) => {
    const refreshToken = getRefreshToken();
    try {
      if (scope === 'all') {
        await authService.logoutAll();
      } else if (refreshToken) {
        await authService.logout({ refreshToken });
      }
    } catch {
      // Clear local session even if server token was already expired or revoked
    } finally {
      clearTokens();
      setLogoutDialogOpen(false);
      setUser(EMPTY_USER);
      setIsAuthenticated(false);
      setNotice({
        id: String(Date.now()),
        tone: 'info',
        title: scope === 'all' ? 'Logged Out From All Devices' : 'Logged Out Successfully',
        message:
          scope === 'all'
            ? 'All active refresh sessions have been revoked.'
            : 'Your current session has been ended securely.',
      });
    }
  }, []);

  const hasRole = useCallback(
    (role: string) => user.roles.includes(role),
    [user.roles]
  );

  const hasPermission = useCallback(
    (permission: string) => user.permissions.includes(permission),
    [user.permissions]
  );

  const hasAnyPermission = useCallback(
    (permissions: string[]) => permissions.some((p) => user.permissions.includes(p)),
    [user.permissions]
  );

  const pendingResetState = useMemo(() => {
    if (resetStateOverride) return resetStateOverride;
    if (!isHydrated) return { resetToken: null, resetEmail: null };
    return getPendingResetState();
  }, [isHydrated, resetStateOverride]);

  const sessions = useMemo<AuthSessionItem[]>(() => {
    if (!isHydrated || !isAuthenticated) return [];
    return [buildCurrentSession()];
  }, [isHydrated, isAuthenticated]);

  return (
    <AuthContext.Provider
      value={{
        isHydrated,
        isAuthChecking,
        isAuthenticated,
        user,
        sessions,
        internalResetToken: pendingResetState.resetToken,
        resetEmail: pendingResetState.resetEmail,
        notice,
        logoutDialogOpen,
        logoutScope,
        openLogoutDialog,
        closeLogoutDialog,
        setLogoutScope,
        clearNotice,
        login,
        refreshProfile,
        registerUser,
        requestPasswordReset,
        completePasswordReset,
        changePassword,
        confirmLogout,
        hasRole,
        hasPermission,
        hasAnyPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
