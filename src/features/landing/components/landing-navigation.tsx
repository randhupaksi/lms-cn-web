"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { englishNavigationLabels } from "../landing-content.en";
import { landingNavigation } from "../landing-content";
import styles from "./landing-page.module.css";

export function LandingNavigation({ english = false }: { english?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let previousY = window.scrollY;
    let frame = 0;

    const updateNavigation = () => {
      frame = 0;
      const currentY = window.scrollY;
      const focusIsInside = headerRef.current?.contains(document.activeElement);

      setScrolled(currentY > 36);

      if (currentY <= 72 || focusIsInside) {
        setHidden(false);
      } else if (currentY > previousY + 6) {
        setHidden(true);
        setMenuOpen(false);
      } else if (currentY < previousY - 6) {
        setHidden(false);
      }

      previousY = currentY;
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateNavigation);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    updateNavigation();

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const normalizedPathname = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const activeRoute = landingNavigation.find((link) => link.href === normalizedPathname)?.id;
  const navigationItems = english
    ? landingNavigation.map((link) => ({ ...link, label: englishNavigationLabels[link.id] }))
    : landingNavigation;
  const menuButtonLabel = menuOpen
    ? english ? "Close navigation" : "Tutup navigasi"
    : english ? "Open navigation" : "Buka navigasi";
  const headerClassName = [
    styles.header,
    scrolled ? styles.headerScrolled : "",
    hidden ? styles.headerHidden : "",
    menuOpen ? styles.headerMenuOpen : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={headerClassName} ref={headerRef} data-hero-brand>
      <div className={`${styles.container} ${styles.headerInner}`}>
        <Link
          className={styles.brand}
          data-hero-brand-detail
          href="/"
          aria-label={english ? "Citra Negara LMS, home" : "Citra Negara LMS, beranda"}
          onClick={closeMenu}
        >
          <span className={styles.brandMark}>
            <BrandMark size={30} />
          </span>
          <span className={styles.brandCopy}>
            <strong>Citra Negara</strong>
            <span>{english ? "Learning portal" : "Portal pembelajaran"}</span>
          </span>
        </Link>

        <nav className={styles.desktopNav} aria-label={english ? "Main navigation" : "Navigasi utama"}>
          {navigationItems.map((link) => (
            <Link
              aria-current={activeRoute === link.id ? "page" : undefined}
              className={`${styles.navLink} ${activeRoute === link.id ? styles.navLinkActive : ""}`}
              href={link.href as Route}
              key={link.id}
              data-hero-brand-detail
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <Link className={styles.headerLogin} data-hero-brand-detail="fade" href="/login">
            {english ? "Sign in" : "Masuk"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <button
            aria-controls="landing-mobile-nav"
            aria-expanded={menuOpen}
            aria-label={menuButtonLabel}
            className={styles.mobileMenuButton}
            data-hero-brand-detail="fade"
            onClick={() => setMenuOpen((open) => !open)}
            ref={menuButtonRef}
            type="button"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
            <ChevronDown
              className={styles.mobileMenuChevron}
              size={14}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <nav
        aria-label={english ? "Page navigation" : "Navigasi halaman"}
        className={styles.mobileNav}
        hidden={!menuOpen}
        id="landing-mobile-nav"
      >
        {navigationItems.map((link) => (
          <Link
            aria-current={activeRoute === link.id ? "page" : undefined}
            className={`${styles.mobileNavLink} ${activeRoute === link.id ? styles.mobileNavLinkActive : ""}`}
            data-hero-brand-detail
            href={link.href as Route}
            key={link.id}
            onClick={closeMenu}
          >
            {link.label}
          </Link>
        ))}
        <Link className={styles.mobileLogin} data-hero-brand-detail="fade" href="/login" onClick={closeMenu}>
          {english ? "Sign in to LMS" : "Masuk ke LMS"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}
