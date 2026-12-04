"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, KeyRound, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/cn";
import { useAuth } from "@/providers/auth-provider";
import { useSchoolProfile } from "@/providers/school-provider";
import { navigation, roleLabels, type NavigationItem } from "./app-navigation";

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function isNavigationActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function resolvePageLocation(pathname: string, items: NavigationItem[]) {
  const item = [...items]
    .sort((a, b) => b.href.length - a.href.length)
    .find(({ href }) => isNavigationActive(pathname, href));
  return {
    group: item?.group ?? "Akun",
    title: item?.label ?? "Citra Negara LMS",
  };
}

const MOBILE_VIEWPORT_QUERY = "(max-width: 1023px)";

export function AppShell({
  children,
  sidebarCollapsed,
  onSidebarCollapsedChange,
  onChangePassword,
}: Readonly<{
  children: ReactNode;
  sidebarCollapsed: boolean;
  onSidebarCollapsedChange: (collapsed: boolean) => void;
  onChangePassword: () => void;
}>) {
  const school = useSchoolProfile();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean | null>(
    null,
  );
  const [isLoggingOut, setLoggingOut] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mobileViewport = window.matchMedia(MOBILE_VIEWPORT_QUERY);
    const syncViewport = () => {
      setIsMobileViewport(mobileViewport.matches);
      if (!mobileViewport.matches) setSidebarOpen(false);
    };

    syncViewport();
    mobileViewport.addEventListener("change", syncViewport);
    return () => mobileViewport.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (!sidebarOpen || !isMobileViewport) return;
    const toggle = sidebarToggleRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusables = () =>
      Array.from(
        sidebarRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ??
          [],
      );
    focusables()[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items.at(-1)!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      toggle?.focus();
    };
  }, [isMobileViewport, sidebarOpen]);

  if (!user) return null;

  if (pathname.startsWith("/student/attempts/")) {
    return (
      <div className="workspace-shell" data-role={user.role}>
        <a href="#exam-content" className="skip-link button-primary">
          Langsung ke soal ujian
        </a>
        <header className="workspace-topbar">
          <div className="flex items-center gap-3">
            <span className="workspace-user-avatar" aria-hidden="true">
              <BrandMark size={25} />
            </span>
            <div>
              <p className="eyebrow">Mode ujian</p>
              <p className="text-sm font-bold text-foreground">
                Citra Negara LMS
              </p>
            </div>
          </div>
          <StatusBadge tone="neutral">Mode fokus</StatusBadge>
        </header>
        <main
          id="exam-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl px-3 pb-8 sm:px-5 lg:px-8"
        >
          {children}
        </main>
      </div>
    );
  }

  const items = navigation[user.role];
  const roleLabel = roleLabels[user.role];
  const pageLocation = resolvePageLocation(pathname, items);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // The protected layout shows a locked retry state until revocation is confirmed.
    } finally {
      setLoggingOut(false);
    }
  }

  function toggleSidebar() {
    if (window.matchMedia(MOBILE_VIEWPORT_QUERY).matches) {
      setSidebarOpen((open) => !open);
      return;
    }
    onSidebarCollapsedChange(!sidebarCollapsed);
  }

  const sidebarExpanded =
    isMobileViewport === null
      ? undefined
      : isMobileViewport
        ? sidebarOpen
        : !sidebarCollapsed;
  const mobileDrawerOpen = isMobileViewport === true && sidebarOpen;

  return (
    <div className="workspace-shell" data-role={user.role}>
      <a
        href="#main-content"
        className="skip-link button-primary"
        inert={mobileDrawerOpen}
      >
        Langsung ke konten utama
      </a>
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "sidebar-overlay lg:hidden",
          sidebarOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      <aside
        ref={sidebarRef}
        id="application-navigation"
        className={cn(
          "workspace-sidebar",
          sidebarOpen ? "workspace-sidebar-open" : "workspace-sidebar-closed",
          sidebarCollapsed && "workspace-sidebar-desktop-collapsed",
        )}
        aria-label="Navigasi aplikasi"
        role={mobileDrawerOpen ? "dialog" : undefined}
        aria-modal={mobileDrawerOpen || undefined}
        inert={
          isMobileViewport === null
            ? undefined
            : isMobileViewport
              ? !sidebarOpen
              : sidebarCollapsed
        }
      >
        <div className="workspace-brand">
          <div className="workspace-brand-mark">
            <BrandMark size={34} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">
              {school.school_name} LMS
            </p>
            <p className="workspace-role-label mt-1">Portal {roleLabel}</p>
          </div>
        </div>

        <div className="mx-5 h-px bg-white/12" />
        <div className="workspace-sidebar-scroll">
          <nav className="relative z-10" aria-label="Menu utama">
            {Array.from(new Set(items.map((item) => item.group))).map(
              (group) => (
                <div className="workspace-nav-group" key={group}>
                  <p className="workspace-nav-group-label">{group}</p>
                  <div className="space-y-1.5">
                    {items
                      .filter((item) => item.group === group)
                      .map(({ href, label, icon: Icon }) => {
                        const active = isNavigationActive(pathname, href);
                        return (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setSidebarOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "nav-link",
                              active && "nav-link-active",
                            )}
                          >
                            <span className="nav-icon">
                              <Icon aria-hidden="true" size={17} />
                            </span>
                            <span>{label}</span>
                          </Link>
                        );
                      })}
                  </div>
                </div>
              ),
            )}
          </nav>
        </div>

        <div className="workspace-sidebar-footer">
          {mobileDrawerOpen ? (
            <button
              type="button"
              className="workspace-account-link mb-2"
              onClick={() => setSidebarOpen(false)}
            >
              Tutup navigasi
            </button>
          ) : null}
          <div className="workspace-account-dock">
            <span className="workspace-user-avatar">
              {getInitials(user.full_name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {user.full_name}
              </p>
              <p className="workspace-role-label mt-0.5">{roleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangePassword();
              setSidebarOpen(false);
            }}
            className="workspace-account-link mb-2"
          >
            <span className="flex items-center gap-2">
              <KeyRound aria-hidden="true" size={14} /> Ubah kata sandi
            </span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="workspace-sidebar-logout"
            disabled={isLoggingOut}
          >
            <LogOut size={17} /> {isLoggingOut ? "Mengakhiri sesi…" : "Keluar"}
          </button>
        </div>
      </aside>

      <div
        inert={mobileDrawerOpen}
        className={cn(
          "workspace-main",
          sidebarCollapsed && "workspace-main-sidebar-collapsed",
        )}
      >
        <header className="workspace-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              ref={sidebarToggleRef}
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={toggleSidebar}
              aria-label={
                sidebarExpanded === undefined
                  ? "Tampilkan atau sembunyikan navigasi"
                  : sidebarExpanded
                    ? "Sembunyikan navigasi"
                    : "Tampilkan navigasi"
              }
              aria-expanded={sidebarExpanded}
              aria-controls="application-navigation"
            >
              <Menu size={19} />
            </Button>
            <nav
              aria-label="Lokasi halaman"
              className="workspace-breadcrumb min-w-0"
            >
              <Link
                href="/dashboard"
                className="workspace-breadcrumb-school hidden shrink-0 lg:inline"
              >
                {school.school_name}
              </Link>
              <ChevronRight
                className="hidden shrink-0 lg:block"
                size={14}
                aria-hidden="true"
              />
              <span className="workspace-breadcrumb-section hidden shrink-0 sm:inline">
                {pageLocation.group}
              </span>
              <ChevronRight
                className="hidden shrink-0 sm:block"
                size={14}
                aria-hidden="true"
              />
              <span
                aria-current="page"
                className="truncate font-semibold text-foreground"
              >
                {pageLocation.title}
              </span>
            </nav>
          </div>

          <div className="workspace-user">
            <span className="workspace-user-avatar">
              {getInitials(user.full_name)}
            </span>
            <div className="hidden min-w-0 pr-2 sm:block">
              <p className="max-w-44 truncate text-xs font-bold text-foreground">
                {user.full_name}
              </p>
              <p className="mt-0.5 text-xs text-muted">{roleLabel}</p>
            </div>
          </div>
        </header>

        <main id="main-content" className="workspace-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
