import type { ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  Compass,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { englishNavigationLabels } from "../landing-content.en";
import { LandingMotion } from "./landing-motion";
import { LandingNavigation } from "./landing-navigation";
import styles from "./landing-page.module.css";

const footerExploreLinks = [
  { href: "/about", id: "tentang", label: "Tentang LMS", Icon: Compass },
  { href: "/learning-path", id: "alur", label: "Alur belajar", Icon: BookOpen },
  { href: "/school-roles", id: "peran", label: "Akses peran", Icon: UsersRound },
  { href: "/help", id: "bantuan", label: "Pusat bantuan", Icon: CircleHelp },
] as const;

const footerHighlights = [
  "Materi mengikuti course yang diakses",
  "Tugas dengan status dan feedback",
  "Evaluasi dan hasil yang dipublikasikan",
] as const;

const englishFooterHighlights = [
  "Materials for your assigned courses",
  "Assignments with submission status and feedback",
  "Assessments and published results",
] as const;

function LandingFooter({ english }: { english: boolean }) {
  const highlights = english ? englishFooterHighlights : footerHighlights;
  const exploreLinks = footerExploreLinks.map((link) => ({
    ...link,
    label: english ? englishNavigationLabels[link.id] : link.label,
  }));

  return (
    <footer className={styles.footer} data-reveal-group data-reveal-profile="footer">
      <div className={`${styles.container} ${styles.footerPanel}`}>
        <div className={styles.footerIdentity} data-reveal-item data-reveal-from="left">
          <Link
            aria-label={english ? "Citra Negara LMS, home" : "Citra Negara LMS, beranda"}
            className={styles.footerBrand}
            data-reveal-detail="fade"
            href="/"
          >
            <span className={styles.footerBrandMark} data-reveal-detail="fade">
              <BrandMark size={42} />
            </span>
            <span className={styles.footerBrandCopy} data-reveal-detail="fade">
              <span className={styles.footerEyebrow}>
                {english ? "LEARNING PORTAL" : "PORTAL PEMBELAJARAN"}
              </span>
              <strong>Citra Negara LMS</strong>
            </span>
          </Link>
          <p className={styles.footerDescription} data-reveal-detail>
            {english
              ? "Lessons, assignments, and assessments come together in one learning space shaped around your school role."
              : "Materi, tugas, dan evaluasi sekolah tersusun dalam satu ruang belajar yang mengikuti peran akun Anda."}
          </p>
        </div>

        <div className={styles.footerColumn} data-reveal-item>
          <p className={styles.footerHeading} data-reveal-detail>
            {english ? "IN ONE LMS" : "DALAM SATU LMS"}
          </p>
          <ul className={styles.footerFeatureList}>
            {highlights.map((highlight) => (
              <li className={styles.footerFeatureItem} data-reveal-detail key={highlight}>
                <span className={styles.footerFeatureCheck}>
                  <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                </span>
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.footerColumn} data-reveal-item data-reveal-from="right">
          <p className={styles.footerHeading} data-reveal-detail>
            {english ? "EXPLORE & GET HELP" : "JELAJAHI & BANTUAN"}
          </p>
          <nav
            aria-label={english ? "Explore Citra Negara LMS" : "Jelajahi Citra Negara LMS"}
            className={styles.footerQuickLinks}
          >
            {exploreLinks.map(({ href, label, Icon }) => (
              <Link
                aria-label={label}
                className={styles.footerQuickLink}
                data-reveal-detail="fade"
                href={href as Route}
                key={href}
                title={label}
              >
                <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <p className={styles.footerHelpCopy} data-reveal-detail>
            {english
              ? "Use the account provided by your school. For access help, contact your school administrator."
              : "Gunakan akun yang diberikan sekolah. Untuk bantuan akses, hubungi administrator sekolah."}
          </p>
          <Link className={styles.footerAction} data-reveal-detail="fade" href="/login">
            {english ? "Sign in to LMS" : "Masuk ke LMS"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={`${styles.container} ${styles.footerBottom}`}>
        <p className={styles.footerCopyright} data-reveal-item data-reveal-from="fade">
          {english
            ? `© ${new Date().getFullYear()} Citra Negara LMS. All rights reserved.`
            : `© ${new Date().getFullYear()} Citra Negara LMS. Hak cipta dilindungi.`}
        </p>
      </div>
    </footer>
  );
}

export function LandingShell({
  children,
  tone = "dark",
  english = false,
}: {
  children: ReactNode;
  tone?: "dark" | "light";
  english?: boolean;
}) {
  return (
    <div
      className={styles.page}
      data-landing-root
      data-landing-tone={tone}
      lang={english ? "en" : undefined}
    >
      <a className="skip-link" href="#content">
        {english ? "Skip to content" : "Lewati ke konten"}
      </a>
      <LandingNavigation english={english} />
      <LandingMotion />
      <main id="content">
        <span aria-hidden="true" className="sr-only" id="konten" />
        {children}
      </main>
      <LandingFooter english={english} />
    </div>
  );
}
