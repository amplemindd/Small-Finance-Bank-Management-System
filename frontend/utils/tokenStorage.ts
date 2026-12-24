const ACCESS_TOKEN_KEY = 'sfbms_access_token';
const REFRESH_TOKEN_KEY = 'sfbms_refresh_token';
const PERSISTENCE_KEY = 'sfbms_auth_persistence';
const RESET_TOKEN_KEY = 'sfbms_reset_token';
const RESET_EMAIL_KEY = 'sfbms_reset_email';

export type PersistenceMode = 'local' | 'session';

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function getStorage(mode: PersistenceMode): Storage | null {
  if (!isBrowser()) return null;
  try {
    return mode === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function safeGetItem(storage: Storage | null, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(storage: Storage | null, key: string, value: string): void {
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore storage quota or security errors
  }
}

function safeRemoveItem(storage: Storage | null, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function getPersistenceMode(): PersistenceMode {
  if (!isBrowser()) return 'session';
  const sessionMode = safeGetItem(getStorage('session'), PERSISTENCE_KEY);
  if (sessionMode === 'session' || sessionMode === 'local') return sessionMode;
  const localMode = safeGetItem(getStorage('local'), PERSISTENCE_KEY);
  if (localMode === 'local' || localMode === 'session') return localMode;
  return getAccessToken() && safeGetItem(getStorage('local'), ACCESS_TOKEN_KEY) ? 'local' : 'session';
}

export function getAccessToken(): string | null {
  if (memoryAccessToken) return memoryAccessToken;
  if (!isBrowser()) return null;
  const sessionVal = safeGetItem(getStorage('session'), ACCESS_TOKEN_KEY);
  if (sessionVal) {
    memoryAccessToken = sessionVal;
    return sessionVal;
  }
  const localVal = safeGetItem(getStorage('local'), ACCESS_TOKEN_KEY);
  if (localVal) {
    memoryAccessToken = localVal;
    return localVal;
  }
  return null;
}

export function getRefreshToken(): string | null {
  if (memoryRefreshToken) return memoryRefreshToken;
  if (!isBrowser()) return null;
  const sessionVal = safeGetItem(getStorage('session'), REFRESH_TOKEN_KEY);
  if (sessionVal) {
    memoryRefreshToken = sessionVal;
    return sessionVal;
  }
  const localVal = safeGetItem(getStorage('local'), REFRESH_TOKEN_KEY);
  if (localVal) {
    memoryRefreshToken = localVal;
    return localVal;
  }
  return null;
}

export function hasStoredSession(): boolean {
  return Boolean(getAccessToken() || getRefreshToken());
}

export function setTokens(accessToken: string, refreshToken: string, rememberDevice = true): void {
  clearTokens();
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;

  const mode: PersistenceMode = rememberDevice ? 'local' : 'session';
  const target = getStorage(mode);
  safeSetItem(target, PERSISTENCE_KEY, mode);
  safeSetItem(target, ACCESS_TOKEN_KEY, accessToken);
  safeSetItem(target, REFRESH_TOKEN_KEY, refreshToken);
}

export function updateAccessToken(accessToken: string): void {
  memoryAccessToken = accessToken;
  const mode = getPersistenceMode();
  const target = getStorage(mode);
  safeSetItem(target, ACCESS_TOKEN_KEY, accessToken);
}

export function clearTokens(): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  const local = getStorage('local');
  const session = getStorage('session');
  [local, session].forEach((storage) => {
    safeRemoveItem(storage, ACCESS_TOKEN_KEY);
    safeRemoveItem(storage, REFRESH_TOKEN_KEY);
    safeRemoveItem(storage, PERSISTENCE_KEY);
  });
}

export function setPendingResetState(resetToken: string, email: string): void {
  const session = getStorage('session');
  safeSetItem(session, RESET_TOKEN_KEY, resetToken);
  safeSetItem(session, RESET_EMAIL_KEY, email);
}

export function getPendingResetState(): { resetToken: string | null; resetEmail: string | null } {
  const session = getStorage('session');
  return {
    resetToken: safeGetItem(session, RESET_TOKEN_KEY),
    resetEmail: safeGetItem(session, RESET_EMAIL_KEY),
  };
}

export function clearPendingResetState(): void {
  const session = getStorage('session');
  safeRemoveItem(session, RESET_TOKEN_KEY);
  safeRemoveItem(session, RESET_EMAIL_KEY);
}

export function getTokenExpiryLabel(token: string | null): string {
  if (!token) return 'Active session';
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return 'Active session';
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof decoded.exp !== 'number') return 'Active session';

    const diffMs = decoded.exp * 1000 - Date.now();
    if (diffMs <= 0) return 'Expired';

    const totalMinutes = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `Expires in ${days}d ${hours}h`;
    if (hours > 0) return `Expires in ${hours}h ${minutes}m`;
    return `Expires in ${Math.max(1, minutes)}m`;
  } catch {
    return 'Active session';
  }
}
