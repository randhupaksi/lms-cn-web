import Link from "next/link";
import { ArrowRight, LockKeyhole, Plus } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { landingFaqItems } from "../landing-content";
import styles from "./landing-page.module.css";

export function LandingHelp() {
  return (
    <section
      aria-labelledby="help-title"
      className={styles.helpSection}
      data-nav-section
      data-reveal-group
      data-reveal-profile="faq"
      id="help"
    >
      <div className={styles.container} id="bantuan">
        <div className={styles.helpHeading} data-reveal-item>
          <p className={styles.sectionEyebrow} data-reveal-detail>05 / Pusat bantuan</p>
          <h2 className={styles.sectionTitle} data-reveal-detail id="help-title">
            Jawaban untuk langkah belajar sehari-hari
          </h2>
          <p className={styles.sectionDescription} data-reveal-detail>
            Temukan panduan singkat tentang akses akun, course, tugas, dan hasil evaluasi.
          </p>
        </div>

        <div className={styles.helpGrid}>
          <aside aria-labelledby="help-card-title" className={styles.helpCard} data-reveal-item data-reveal-from="left">
            <div className={styles.helpCardArtwork} data-reveal-detail aria-hidden="true">
              <span className={styles.helpCardOrbit} data-reveal-detail>
                <span />
                <span />
                <i />
              </span>
            </div>

            <span className={styles.helpCardMark} data-reveal-detail>
              <BrandMark size={34} />
            </span>
            <p className={styles.helpCardEyebrow} data-reveal-detail>AKSES SEKOLAH</p>
            <h3 data-reveal-detail id="help-card-title">Mulai dengan akun dari sekolah</h3>
            <p className={styles.helpCardDescription} data-reveal-detail>
              Gunakan NIS, NIP, atau username yang diberikan sekolah. Jika akses belum tersedia,
              administrator sekolah dapat memeriksanya.
            </p>
            <Link className={styles.helpCardButton} data-reveal-detail="fade" href="/login">
              Masuk ke LMS <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <p className={styles.helpCardNote} data-reveal-detail>
              <LockKeyhole data-reveal-detail size={14} aria-hidden="true" />
              Gunakan kata sandi akun Anda
            </p>
          </aside>

          <div className={styles.faqList}>
            {landingFaqItems.map((item, index) => (
              <details
                className={styles.faqItem}
                data-reveal-item
                data-reveal-from={index % 2 === 0 ? "right" : "left"}
                key={item.question}
                open={index === 0}
              >
                <summary data-reveal-detail>
                  <span className={styles.faqNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.faqQuestion}>{item.question}</span>
                  <Plus className={styles.faqToggle} size={20} aria-hidden="true" />
                </summary>
                <div className={styles.faqAnswer} data-reveal-detail>
                  <p data-reveal-detail>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
