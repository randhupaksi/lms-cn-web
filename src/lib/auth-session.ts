let accessToken: string | null = null;
const pendingLogoutKey = "lms-cn-pending-logout";
type SessionInvalidationListener = (message: string) => void;
type PendingLogoutListener = () => void;
const invalidationListeners = new Set<SessionInvalidationListener>();
const refreshUnavailableListeners = new Set<SessionInvalidationListener>();
const pendingLogoutListeners = new Set<PendingLogoutListener>();

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function clearAccessToken() {
  accessToken = null;
}

export function hasPendingLogout() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(pendingLogoutKey) === "true";
  } catch {
    return false;
  }
}

function notifyPendingLogoutChange() {
  pendingLogoutListeners.forEach((listener) => listener());
}

export function subscribeToPendingLogout(listener: PendingLogoutListener) {
  pendingLogoutListeners.add(listener);
  return () => {
    pendingLogoutListeners.delete(listener);
  };
}

export function markPendingLogout() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(pendingLogoutKey, "true");
  } catch {
    // The in-memory provider still keeps access locked for this page session.
  }
  notifyPendingLogoutChange();
}

export function clearPendingLogout() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(pendingLogoutKey);
  } catch {
    // Storage may be unavailable in privacy-restricted browser contexts.
  }
  notifyPendingLogoutChange();
}

export function invalidateSession(
  message = "Sesi Anda telah berakhir. Silakan masuk kembali.",
) {
  clearAccessToken();
  clearPendingLogout();
  invalidationListeners.forEach((listener) => listener(message));
}

export function subscribeToSessionInvalidation(
  listener: SessionInvalidationListener,
) {
  invalidationListeners.add(listener);
  return () => {
    invalidationListeners.delete(listener);
  };
}

export function reportSessionRefreshUnavailable(
  message = "Sesi belum dapat diperbarui karena gangguan sementara. Akses tetap terkunci; coba lagi.",
) {
  clearAccessToken();
  refreshUnavailableListeners.forEach((listener) => listener(message));
}

export function subscribeToSessionRefreshUnavailable(
  listener: SessionInvalidationListener,
) {
  refreshUnavailableListeners.add(listener);
  return () => {
    refreshUnavailableListeners.delete(listener);
  };
}
