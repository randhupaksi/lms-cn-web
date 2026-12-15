"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/providers/auth-provider";
import { useSchoolProfile } from "@/providers/school-provider";
import { useToast } from "@/providers/toast-provider";
import { SessionRecoveryPanel } from "@/features/auth/components/session-recovery-panel";

const LOGGED_OUT_SESSION_MESSAGE = "Sesi telah diakhiri. Silakan masuk kembali.";

const learningSteps = [
  {
    title: "Materi",
    description: "Buka materi dari course yang Anda akses.",
  },
  {
    title: "Tugas",
    description: "Periksa instruksi, tenggat, dan status pengumpulan.",
  },
  {
    title: "Evaluasi",
    description: "Ikuti ujian atau kelola evaluasi sesuai peran Anda.",
  },
];

export function LoginWorkspace() {
  const school = useSchoolProfile();
  const router = useRouter();
  const { success: notifySuccess } = useToast();
  const {
    login,
    isLoading: checkingSession,
    sessionMessage,
    sessionStatus,
    logoutPending,
    retrySession,
    retryLogout,
  } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const hasNotifiedLogoutRef = useRef(false);

  useEffect(() => {
    if (
      sessionStatus !== "anonymous" ||
      sessionMessage !== LOGGED_OUT_SESSION_MESSAGE ||
      hasNotifiedLogoutRef.current
    ) {
      return;
    }
    hasNotifiedLogoutRef.current = true;
    notifySuccess(LOGGED_OUT_SESSION_MESSAGE);
  }, [notifySuccess, sessionMessage, sessionStatus]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (logoutPending) return;
    setError(null);
    setLoading(true);
    try {
      await login({ identifier, password });
      router.replace("/dashboard");
    } catch {
      setError("Identitas atau kata sandi tidak valid.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSessionRetry() {
    setRecovering(true);
    try {
      if (await retrySession()) router.replace("/dashboard");
    } finally {
      setRecovering(false);
    }
  }

  async function handleLogoutRetry() {
    setRecovering(true);
    try {
      await retryLogout();
    } catch {
      // The provider retains the locked state and recovery message.
    } finally {
      setRecovering(false);
    }
  }

  return (
    <main className="login-canvas">
      <section
        className="login-brand-panel"
        aria-label="Tentang Citra Negara LMS"
      >
        <div className="login-brand-content">
          <div className="grid justify-items-start gap-6">
            <Link href="/" className="login-back-link">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Kembali ke beranda</span>
            </Link>
            <div className="flex items-center gap-4">
              <span className="workspace-brand-mark">
                <BrandMark size={36} />
              </span>
              <div>
                <p className="text-base font-semibold">{school.school_name}</p>
                <p className="login-brand-caption mt-1">
                  Portal pembelajaran dan ujian
                </p>
              </div>
            </div>
          </div>
          <div className="login-brand-statement">
            <p className="login-brand-caption mb-5">PORTAL PEMBELAJARAN</p>
            <h2 className="login-brand-title">
              Materi, tugas, dan ujian dalam satu alur belajar
            </h2>
            <p className="mt-6 max-w-md text-sm leading-7 opacity-90">
              Masuk untuk membuka materi, meninjau tugas, atau mengelola
              evaluasi sesuai peran Anda.
            </p>
            <ol className="login-learning-path" aria-label="Alur pembelajaran">
              {learningSteps.map(({ title, description }, index) => (
                <li className="login-learning-step" key={title}>
                  <span className="login-learning-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="login-form-panel login-form-panel-with-back">
        <div className="login-mobile-back-action lg:hidden">
          <Link href="/" className="login-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Kembali ke beranda</span>
          </Link>
        </div>
        <div className="login-card">
          <div className="login-mobile-brand mb-8 flex items-center gap-3 lg:hidden">
            <span className="workspace-user-avatar size-12" aria-hidden="true">
              <BrandMark size={32} />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">
                {school.school_name} LMS
              </p>
              <p className="text-xs text-muted">Portal akademik sekolah</p>
            </div>
          </div>

          <div className="login-form-intro">
            <div className="login-form-kicker">
              <span className="login-form-mark" aria-hidden="true">
                <BrandMark size={28} />
              </span>
              <p className="eyebrow">Akses akun</p>
            </div>
            <h1 className="login-form-title">Selamat Datang!</h1>
            <p className="login-form-description">
              Siswa masuk dengan NIS; akun lain menggunakan NIP atau username.
            </p>
          </div>

          {sessionStatus === "unavailable" ? (
            <SessionRecoveryPanel
              message={sessionMessage ?? "Sesi belum dapat diverifikasi."}
              actionLabel="Coba verifikasi sesi lagi"
              pending={recovering}
              onRetry={() => void handleSessionRetry()}
            />
          ) : null}
          {logoutPending ? (
            <SessionRecoveryPanel
              message={sessionMessage ?? "Server belum mengonfirmasi pengakhiran sesi."}
              actionLabel="Coba lagi mengakhiri sesi"
              pending={recovering}
              onRetry={() => void handleLogoutRetry()}
            />
          ) : null}

          {!logoutPending ? (
            <form
            className="space-y-5"
            aria-label="Formulir masuk"
            onSubmit={handleSubmit}
          >
            <label className="field-label">
              Identitas
              <input
                className="field-input"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="NIS, NIP, atau username"
                autoComplete="username"
                required
              />
            </label>

            <div className="field-label">
              <label htmlFor="login-password">Kata sandi</label>
              <span className="relative block">
                <input
                  id="login-password"
                  className="field-input pr-12"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi akun Anda"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-xl text-muted transition-colors hover:bg-primary-soft hover:text-primary"
                  aria-controls="login-password"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              </span>
            </div>

            {error ||
            (sessionMessage &&
              sessionStatus === "anonymous" &&
              sessionMessage !== LOGGED_OUT_SESSION_MESSAGE) ? (
              <div
                className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
                role="alert"
              >
                <LockKeyhole className="mt-0.5 shrink-0" size={17} />
                <p>{error ?? sessionMessage}</p>
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || checkingSession || logoutPending}
            >
              <LogIn size={17} /> {loading ? "Memverifikasi…" : "Masuk ke LMS"}
            </Button>
            </form>
          ) : null}
          <div className="mt-6 flex items-center justify-center gap-2 border-t border-border pt-5 text-xs text-muted">
            <LockKeyhole size={14} /> Gunakan akun yang diberikan sekolah.
          </div>
        </div>
      </section>
    </main>
  );
}
