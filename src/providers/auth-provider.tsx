"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  clearAccessToken,
  clearEstablishedSession,
  clearPendingLogout,
  getAccessToken,
  hasEstablishedSession,
  hasPendingLogout,
  markSessionEstablished,
  markPendingLogout,
  setAccessToken,
  subscribeToPendingLogout,
  subscribeToSessionInvalidation,
  subscribeToSessionRefreshUnavailable,
} from "@/lib/auth-session";
import * as authService from "@/services/auth.service";
import type { LoginInput } from "@/services/auth.service";
import type { User } from "@/types/api";
import {
  clearSessionDrafts,
  clearSessionDraftsExceptUser,
} from "@/lib/session-drafts";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  sessionStatus: "checking" | "authenticated" | "anonymous" | "unavailable" | "logout-pending";
  sessionMessage: string | null;
  logoutPending: boolean;
  isLogoutRetrying: boolean;
  login: (input: LoginInput) => Promise<User>;
  logout: () => Promise<void>;
  retrySession: () => Promise<boolean>;
  retryLogout: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

const TRANSIENT_SESSION_MESSAGE =
  "Sesi belum dapat diverifikasi karena gangguan sementara. Akses tetap terkunci; coba lagi.";
const LOGOUT_PENDING_MESSAGE =
  "Server belum mengonfirmasi pengakhiran sesi. Akses lokal tetap terkunci; coba lagi untuk memastikan sesi berakhir.";

function isUnauthorizedSessionError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const queryClient = useQueryClient();
  const persistedLogoutPending = useSyncExternalStore(
    subscribeToPendingLogout,
    hasPendingLogout,
    () => false,
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<AuthContextValue["sessionStatus"]>("checking");
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [isLogoutRetrying, setLogoutRetrying] = useState(false);
  const logoutAccessToken = useRef<string | null>(null);
  const logoutPending =
    persistedLogoutPending || sessionStatus === "logout-pending";

  useEffect(
    () =>
      subscribeToSessionInvalidation((message) => {
        clearSessionDrafts();
        queryClient.clear();
        clearPendingLogout();
        logoutAccessToken.current = null;
        setUser(null);
        setSessionStatus("anonymous");
        setSessionMessage(message);
        setLoading(false);
      }),
    [queryClient],
  );

  useEffect(
    () =>
      subscribeToSessionRefreshUnavailable((message) => {
        const hadEstablishedSession = hasEstablishedSession();
        clearAccessToken();
        queryClient.clear();
        setUser(null);
        setLoading(false);
        if (hasPendingLogout()) {
          setSessionStatus("logout-pending");
          setSessionMessage(LOGOUT_PENDING_MESSAGE);
        } else {
          setSessionStatus(hadEstablishedSession ? "unavailable" : "anonymous");
          setSessionMessage(
            hadEstablishedSession ? message || TRANSIENT_SESSION_MESSAGE : null,
          );
        }
      }),
    [queryClient],
  );

  const restoreSession = useCallback(async () => {
    const hadEstablishedSession = hasEstablishedSession();
    clearAccessToken();
    setUser(null);
    setSessionStatus("checking");
    setLoading(true);
    try {
      const session = await authService.refreshSession();
      clearSessionDraftsExceptUser(session.user.id);
      setAccessToken(session.access_token);
      markSessionEstablished();
      setUser(session.user);
      setSessionStatus("authenticated");
      setSessionMessage(null);
      return true;
    } catch (error) {
      clearAccessToken();
      setUser(null);
      if (isUnauthorizedSessionError(error)) {
        clearEstablishedSession();
        clearSessionDrafts();
        setSessionStatus("anonymous");
        setSessionMessage(
          hadEstablishedSession
            ? "Sesi tidak valid atau telah berakhir. Silakan masuk kembali."
            : null,
        );
      } else if (hadEstablishedSession) {
        setSessionStatus("unavailable");
        setSessionMessage(TRANSIENT_SESSION_MESSAGE);
      } else {
        setSessionStatus("anonymous");
        setSessionMessage(null);
      }
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && !hasPendingLogout()) void restoreSession();
    });
    return () => {
      active = false;
    };
  }, [restoreSession]);

  const retrySession = useCallback(async () => {
    if (logoutPending) {
      setSessionStatus("logout-pending");
      setSessionMessage(LOGOUT_PENDING_MESSAGE);
      return false;
    }
    return restoreSession();
  }, [logoutPending, restoreSession]);

  const attemptLogout = useCallback(async () => {
    setLogoutRetrying(true);
    try {
      let token = getAccessToken() ?? logoutAccessToken.current;
      if (!token) {
        token = (await authService.refreshSession()).access_token;
      }
      clearAccessToken();
      await authService.logout(token);
      clearEstablishedSession();
      clearPendingLogout();
      logoutAccessToken.current = null;
      queryClient.clear();
      setUser(null);
      setSessionStatus("anonymous");
      setSessionMessage("Sesi telah diakhiri. Silakan masuk kembali.");
    } catch (error) {
      clearAccessToken();
      queryClient.clear();
      setUser(null);
      if (isUnauthorizedSessionError(error)) {
        clearEstablishedSession();
        clearPendingLogout();
        logoutAccessToken.current = null;
        setSessionStatus("anonymous");
        setSessionMessage("Sesi sudah tidak valid. Silakan masuk kembali.");
      } else {
        markPendingLogout();
        setSessionStatus("logout-pending");
        setSessionMessage(LOGOUT_PENDING_MESSAGE);
      }
      throw error;
    } finally {
      setLogoutRetrying(false);
    }
  }, [queryClient]);

  const logout = useCallback(async () => {
    clearSessionDrafts();
    logoutAccessToken.current = getAccessToken();
    markPendingLogout();
    clearAccessToken();
    queryClient.clear();
    setUser(null);
    setSessionStatus("logout-pending");
    setSessionMessage(LOGOUT_PENDING_MESSAGE);
    setLoading(false);
    await attemptLogout();
  }, [attemptLogout, queryClient]);

  const retryLogout = useCallback(async () => {
    clearSessionDrafts();
    markPendingLogout();
    clearAccessToken();
    queryClient.clear();
    setUser(null);
    setSessionStatus("logout-pending");
    setSessionMessage(LOGOUT_PENDING_MESSAGE);
    setLoading(false);
    await attemptLogout();
  }, [attemptLogout, queryClient]);

  const login = useCallback(async (input: LoginInput) => {
    if (logoutPending) {
      throw new Error("Selesaikan pengakhiran sesi sebelum masuk kembali.");
    }
    const session = await authService.login(input);
    clearSessionDraftsExceptUser(session.user.id);
    clearPendingLogout();
    logoutAccessToken.current = null;
    setAccessToken(session.access_token);
    markSessionEstablished();
    setUser(session.user);
    setSessionStatus("authenticated");
    setSessionMessage(null);
    return session.user;
  }, [logoutPending]);

  const effectiveSessionStatus: AuthContextValue["sessionStatus"] = logoutPending
    ? "logout-pending"
    : sessionStatus;
  const effectiveSessionMessage = logoutPending
    ? LOGOUT_PENDING_MESSAGE
    : sessionMessage;
  const isLoading = loading && !logoutPending;
  const value = useMemo(
    () => ({
      user,
      isLoading,
      sessionStatus: effectiveSessionStatus,
      sessionMessage: effectiveSessionMessage,
      logoutPending,
      isLogoutRetrying,
      login,
      logout,
      retrySession,
      retryLogout,
    }),
    [user, isLoading, effectiveSessionStatus, effectiveSessionMessage, logoutPending, isLogoutRetrying, login, logout, retrySession, retryLogout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
