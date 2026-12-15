"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Info, X } from "lucide-react";

type ToastTone = "success" | "error" | "warning" | "info";
type Toast = { id: number; message: string; tone: ToastTone; exiting?: boolean };
type ToastContextValue = Record<ToastTone, (message: string) => void> & {
  registerErrorDialog: (id: string, open: boolean) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast harus digunakan di dalam ToastProvider.");
  }
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(0);
  const errorDialogIds = useRef(new Set<string>());

  const push = useCallback((tone: ToastTone, message: string) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone });
  }, []);
  const success = useCallback((message: string) => push("success", message), [push]);
  const error = useCallback((message: string) => {
    if (errorDialogIds.current.size > 0) return;
    push("error", message);
  }, [push]);
  const warning = useCallback((message: string) => push("warning", message), [push]);
  const info = useCallback((message: string) => push("info", message), [push]);
  const registerErrorDialog = useCallback((id: string, open: boolean) => {
    if (open) {
      errorDialogIds.current.add(id);
      setToast((current) => current?.tone === "error" ? null : current);
    } else {
      errorDialogIds.current.delete(id);
    }
  }, []);
  const dismiss = useCallback(() => {
    setToast((current) => current ? { ...current, exiting: true } : current);
  }, []);
  const value = useMemo(
    () => ({ success, error, warning, info, registerErrorDialog }),
    [success, error, warning, info, registerErrorDialog],
  );
  const toastId = toast?.id;
  const toastTone = toast?.tone;
  const toastExiting = toast?.exiting;

  useEffect(() => {
    if (toastId === undefined) return;
    const duration = toastExiting
      ? 180
      : toastTone === "error" || toastTone === "warning"
        ? 8000
        : 5000;
    const timer = window.setTimeout(() => {
      setToast((current) => {
        if (current?.id !== toastId) return current;
        return toastExiting ? null : { ...current, exiting: true };
      });
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toastExiting, toastId, toastTone]);

  const ToastIcon = toast?.tone === "error"
    ? CircleAlert
    : toast?.tone === "warning"
      ? AlertTriangle
      : toast?.tone === "info"
        ? Info
        : CheckCircle2;
  const title = toast?.tone === "error"
    ? "Tidak berhasil"
    : toast?.tone === "warning"
      ? "Perlu diperiksa"
      : toast?.tone === "info"
        ? "Informasi"
        : "Berhasil";

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast ? (
          <div className={`toast-${toast.tone}${toast.exiting ? " toast-exit" : ""}`} role={toast.tone === "error" ? "alert" : "status"} key={toast.id}>
            <ToastIcon
              className={`toast-${toast.tone}-icon`}
              aria-hidden="true"
              size={19}
            />
            <div className={`toast-${toast.tone}-copy`}>
              <strong>{title}</strong>
              <span>{toast.message}</span>
            </div>
            <button
              className="toast-dismiss"
              type="button"
              onClick={dismiss}
              aria-label="Tutup notifikasi"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}
