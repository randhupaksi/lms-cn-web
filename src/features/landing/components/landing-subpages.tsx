import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  CircleHelp,
  Compass,
  GraduationCap,
  KeyRound,
  Layers3,
  LockKeyhole,
  School,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { learningSteps, roleProfiles } from "../landing-content";
import { LandingHelp } from "./landing-help";
import { LandingShell } from "./landing-shell";
import styles from "./landing-page.module.css";

export type LandingDestination = "about" | "learning" | "roles" | "help";

const destinationContent: Record<
  LandingDestination,
  {
    number: string;
    eyebrow: string;
    firstLine: string;
    secondLine: string;
    description: string;
    anchor: string;
    anchorLabel: string;
  }
> = {
  about: {
    number: "02",
    eyebrow: "TENTANG LMS · CITRA NEGARA",
    firstLine: "Kenali",
    secondLine: "Citra Negara LMS",
    description:
      "Portal pembelajaran dan evaluasi sekolah yang menghubungkan struktur akademik, course, dan akses tiap akun.",
    anchor: "lms-foundations",
    anchorLabel: "Kenali fondasinya",
  },
  learning: {
    number: "03",
    eyebrow: "ALUR BELAJAR · MATERI KE EVALUASI",
    firstLine: "Dari course",
    secondLine: "sampai hasil belajar",
    description:
      "Mulai dari course yang diikuti, buka materi, lanjutkan tugas, lalu ikuti evaluasi yang tersedia untuk akun Anda.",
    anchor: "learning-steps",
    anchorLabel: "Jelajahi langkahnya",
  },
  roles: {
    number: "04",
    eyebrow: "AKSES PERAN · RUANG SEKOLAH",
    firstLine: "Akses yang",
    secondLine: "mengikuti tanggung jawab",
    description:
      "Siswa, guru, dan pengelola sekolah melihat kegiatan sesuai tugas serta hak akses yang ditetapkan untuk akun mereka.",
    anchor: "role-directory",
    anchorLabel: "Temukan peran Anda",
  },
  help: {
    number: "05",
    eyebrow: "PUSAT BANTUAN · PANDUAN AKUN",
    firstLine: "Butuh arah",
    secondLine: "untuk mulai belajar?",
    description:
      "Temukan jawaban praktis tentang akses akun, course, tugas, dan kapan hasil evaluasi tersedia.",
    anchor: "lms-answers",
    anchorLabel: "Cari jawaban",
  },
};

const roleIcons: readonly LucideIcon[] = [
  BookOpen,
  GraduationCap,
  Compass,
  LockKeyhole,
  ShieldCheck,
  Layers3,
];

function DestinationArtworkFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.destinationArtwork} data-destination-parallax data-hero-art>
      {children}
    </div>
  );
}

function AboutArtwork() {
  return (
    <DestinationArtworkFrame>
      <div className={styles.destinationAboutVisual}>
        <span className={styles.destinationAboutOrbit} data-hero-art-orbit>
          <i />
          <i />
        </span>
        <span className={styles.destinationAboutStamp} data-hero-art-detail>
          <BrandMark size={54} />
        </span>
        <span className={styles.destinationAboutEyebrow} data-hero-art-detail>CITRA NEGARA · LMS</span>
        <strong className={styles.destinationAboutTitle} data-hero-art-detail>Satu sekolah, satu portal pembelajaran</strong>
        <div className={styles.destinationAboutRibbon} data-hero-art-detail>
          <span data-hero-art-detail>Course</span>
          <i data-hero-art-detail />
          <span data-hero-art-detail>Materi</span>
          <i data-hero-art-detail />
          <span data-hero-art-detail>Evaluasi</span>
        </div>
        <span className={styles.destinationAboutNote} data-hero-art-detail>
          Satu portal sekolah
        </span>
      </div>
    </DestinationArtworkFrame>
  );
}

function LearningArtwork() {
  const icons = [BookOpen, ClipboardCheck, GraduationCap];

  return (
    <DestinationArtworkFrame>
      <div className={styles.destinationLearningMap}>
        <div className={styles.destinationLearningMapHeading} data-hero-art-detail>
          <span>JEJAK BELAJAR</span>
          <span data-hero-art-detail>01 — 03</span>
        </div>
        <div className={styles.destinationLearningMapRoute} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <ol className={styles.destinationLearningMapNodes}>
          {learningSteps.map((step, index) => {
            const Icon = icons[index];
            return (
              <li className={styles.destinationLearningMapNode} data-hero-art-detail key={step.id}>
                <span className={styles.destinationLearningMapNumber} data-hero-art-detail>{step.number}</span>
                <span className={styles.destinationLearningMapIcon} data-hero-art-detail>
                  <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <strong data-hero-art-detail>{step.title}</strong>
                <span data-hero-art-detail>{index === 0 ? "Baca dan pelajari" : index === 1 ? "Kerjakan instruksi" : "Ikuti evaluasi"}</span>
              </li>
            );
          })}
        </ol>
        <span className={styles.destinationLearningMapFoot} data-hero-art-detail>
          <span />
          Kegiatan mengikuti course yang ditugaskan
        </span>
      </div>
    </DestinationArtworkFrame>
  );
}

function RolesArtwork() {
  return (
    <DestinationArtworkFrame>
      <div className={styles.destinationRolesVisual}>
        <span className={styles.destinationRolesOrbit} data-hero-art-orbit>
          <i />
        </span>
        <div className={styles.destinationRolesCore}>
          <span className={styles.destinationRolesCoreMark} data-hero-art-detail><BrandMark size={44} /></span>
          <span data-hero-art-detail>AKSES SEKOLAH</span>
          <strong data-hero-art-detail>Sesuai peran</strong>
        </div>
        <div className={styles.destinationRolesCloud}>
          {roleProfiles.map((profile, index) => {
            const Icon = roleIcons[index];
            return (
              <span className={styles.destinationRoleToken} data-hero-art-detail key={profile.id}>
                <Icon data-hero-art-detail size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
            );
          })}
        </div>
      </div>
    </DestinationArtworkFrame>
  );
}

function HelpArtwork() {
  const topics = [
    { title: "Akses akun", icon: KeyRound },
    { title: "Course dan tugas", icon: BookOpen },
    { title: "Hasil evaluasi", icon: GraduationCap },
  ];

  return (
    <DestinationArtworkFrame>
      <div className={styles.destinationHelpVisual}>
        <span className={styles.destinationHelpHalo} data-hero-art-orbit>
          <i />
        </span>
        <div className={styles.destinationHelpVisualHeading} data-hero-art-detail>
          <span className={styles.destinationHelpIcon} data-hero-art-detail>
            <CircleHelp size={25} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span data-hero-art-detail>
            <span data-hero-art-detail>PUSAT BANTUAN</span>
            <strong data-hero-art-detail>Mulai dari topik</strong>
          </span>
        </div>
        <div className={styles.destinationHelpTopics}>
          {topics.map((topic, index) => {
            const Icon = topic.icon;
            return (
              <div className={styles.destinationHelpTopic} key={topic.title}>
                <span data-hero-art-detail>{String(index + 1).padStart(2, "0")}</span>
                <Icon data-hero-art-detail size={18} strokeWidth={1.8} aria-hidden="true" />
                <strong data-hero-art-detail>{topic.title}</strong>
                <ArrowRight data-hero-art-detail size={15} aria-hidden="true" />
              </div>
            );
          })}
        </div>
        <span className={styles.destinationHelpVisualNote} data-hero-art-detail>
          Jawaban praktis untuk kegiatan LMS
        </span>
      </div>
    </DestinationArtworkFrame>
  );
}

function DestinationArtwork({ kind }: { kind: LandingDestination }) {
  const artwork = {
    about: <AboutArtwork />,
    learning: <LearningArtwork />,
    roles: <RolesArtwork />,
    help: <HelpArtwork />,
  }[kind];

  return (
    <div aria-hidden="true" className={styles.destinationArtworkFrame}>
      {artwork}
    </div>
  );
}

function DestinationHero({ kind }: { kind: LandingDestination }) {
  const content = destinationContent[kind];

  return (
    <section
      aria-labelledby="destination-title"
      className={styles.destinationHero}
      data-destination-section
      data-destination-kind={kind}
      data-hero-section
    >
      <div className={styles.heroBackdrop} aria-hidden="true">
        <span className={styles.heroBackdropGlow} />
      </div>
      <div className={`${styles.container} ${styles.destinationHeroInner}`}>
        <div className={styles.destinationHeroCopy}>
          <p className={styles.heroEyebrow} data-hero-kicker>
            <span className={styles.heroEyebrowDot} aria-hidden="true" />
            {content.eyebrow}
          </p>
          <h1 className={styles.destinationHeroTitle} id="destination-title">
            <span className={styles.heroTitleLine} data-hero-line>
              <span>{content.firstLine}</span>
            </span>
            <span className={styles.heroTitleLine} data-hero-line>
              <span className={styles.heroTitleAccent}>{content.secondLine}</span>
            </span>
          </h1>
          <p className={styles.destinationHeroDescription} data-hero-description>
            {content.description}
          </p>
          <div className={styles.destinationHeroActions} data-hero-actions>
            <a className={styles.primaryButton} href={`#${content.anchor}`}>
              <span data-hero-action-detail>{content.anchorLabel}</span>
              <ArrowDown data-hero-action-detail size={16} aria-hidden="true" />
            </a>
            <Link className={styles.secondaryLink} href="/login">
              <span data-hero-action-detail>Masuk ke LMS</span>
              <ArrowRight data-hero-action-detail size={16} aria-hidden="true" />
            </Link>
          </div>
          <div
            className={`${styles.destinationHeroTrail} ${kind === "help" ? styles.destinationHeroTrailHelp : ""}`}
            data-hero-sequence-item
          >
            {kind === "help" ? (
              <>
                <KeyRound data-hero-sequence-detail size={15} aria-hidden="true" />
                <span data-hero-sequence-detail>NIS</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>NIP</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>Username</span>
              </>
            ) : kind === "roles" ? (
              <>
                <span data-hero-sequence-detail>06</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>Peran sekolah</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>Satu LMS</span>
              </>
            ) : (
              <>
                <span data-hero-sequence-detail>{content.number}</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>Citra Negara LMS</span>
                <i data-hero-sequence-detail />
                <span data-hero-sequence-detail>{content.eyebrow.split(" · ")[0]}</span>
              </>
            )}
          </div>
        </div>
        <DestinationArtwork kind={kind} />
      </div>
    </section>
  );
}

const aboutPrinciples = [
  {
    number: "01",
    title: "Akses yang jelas",
    description:
      "Satu identitas sekolah digunakan untuk masuk. Course dan ruang yang terlihat mengikuti penugasan akun.",
    detail: "Gunakan NIS, NIP, atau username yang terdaftar beserta kata sandi dari sekolah.",
    icon: LockKeyhole,
  },
  {
    number: "02",
    title: "Kegiatan tersambung",
    description:
      "Materi, tugas, dan evaluasi berada di dalam course yang menjadi ruang belajar bersama.",
    detail: "Progress materi, status pengumpulan, feedback, dan hasil yang telah dipublikasikan dapat ditinjau sesuai peran.",
    icon: Layers3,
  },
  {
    number: "03",
    title: "Peran tetap terjaga",
    description:
      "Setiap pengguna mendapat ruang dan perangkat yang sesuai dengan tanggung jawabnya di sekolah.",
    detail: "Akses akun dan kegiatan akademik dibatasi mengikuti izin yang ditetapkan untuk masing-masing peran.",
    icon: ShieldCheck,
  },
] as const;

function AboutPageContent() {
  return (
    <>
      <section
        aria-labelledby="about-foundations-title"
        className={styles.destinationFoundation}
        data-reveal-group
        data-reveal-profile="editorial"
        id="lms-foundations"
      >
        <div className={styles.container} id="fondasi-lms">
          <div className={styles.destinationSectionHeading} data-reveal-item>
            <p className={styles.sectionEyebrow} data-reveal-detail>Sebuah ekosistem belajar</p>
            <h2 className={styles.sectionTitle} data-reveal-detail id="about-foundations-title">
              Dibangun untuk ritme belajar sekolah
            </h2>
            <p className={styles.sectionDescription} data-reveal-detail>
              Dari akun sekolah hingga kegiatan course, setiap bagian punya tempat dan tujuan.
            </p>
          </div>

          <div className={styles.destinationManifest}>
            <div className={styles.destinationManifestVisual} data-reveal-item data-reveal-from="left">
              <span className={styles.destinationManifestOrb} data-reveal-detail>
                <i />
              </span>
              <span className={styles.destinationManifestMark} data-reveal-detail>
                <BrandMark size={72} />
              </span>
              <span className={styles.destinationManifestLabel} data-reveal-detail>CITRA NEGARA · LMS</span>
              <span className={styles.destinationManifestCaption} data-reveal-detail>
                Materi <i /> Tugas <i /> Evaluasi
              </span>
            </div>
            <div className={styles.destinationPrinciples}>
              {aboutPrinciples.map((principle) => {
                const Icon = principle.icon;
                return (
                  <details
                    className={styles.destinationPrinciple}
                    data-reveal-item
                    key={principle.number}
                    name="lms-principles"
                  >
                    <summary data-reveal-detail>
                      <span className={styles.destinationPrincipleNumber} data-reveal-detail>{principle.number}</span>
                      <span className={styles.destinationPrincipleIcon} data-reveal-detail>
                        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <span className={styles.destinationPrincipleCopy} data-reveal-detail>
                        <strong>{principle.title}</strong>
                        <span>{principle.description}</span>
                      </span>
                      <ArrowRight className={styles.destinationPrincipleArrow} data-reveal-detail size={18} aria-hidden="true" />
                    </summary>
                    <p data-reveal-detail>{principle.detail}</p>
                  </details>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="about-scope-title"
        className={styles.destinationScope}
        data-reveal-group
        data-reveal-profile="sequence"
      >
        <div className={styles.container}>
          <div className={styles.destinationScopeHeading} data-reveal-item>
            <p className={styles.sectionEyebrow} data-reveal-detail>Lingkup yang nyata</p>
            <h2 data-reveal-detail id="about-scope-title">Dari administrasi akademik sampai hasil ujian</h2>
          </div>
          <div className={styles.destinationScopeList}>
            {[
              {
                number: "A",
                title: "Struktur akademik",
                description: "Course menghubungkan konteks kelas, guru yang ditugaskan, dan siswa yang terdaftar.",
                icon: School,
              },
              {
                number: "B",
                title: "Kegiatan di course",
                description: "Materi, lampiran terlindungi, progress, pengumpulan tugas, dan feedback berada pada ruang course.",
                icon: BookOpen,
              },
              {
                number: "C",
                title: "Evaluasi dan hasil",
                description: "Guru mengelola ujian pilihan ganda dan menentukan kapan hasilnya dapat dilihat siswa.",
                icon: ClipboardCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <article className={styles.destinationScopeItem} data-reveal-item data-reveal-from={item.number === "B" ? "right" : "left"} key={item.number}>
                  <span className={styles.destinationScopeLetter} data-reveal-detail>{item.number}</span>
                  <span className={styles.destinationScopeIcon} data-reveal-detail>
                    <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 data-reveal-detail>{item.title}</h3>
                    <p data-reveal-detail>{item.description}</p>
                  </div>
                  <ArrowRight data-reveal-detail size={18} aria-hidden="true" />
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

function LearningPageContent() {
  return (
    <section
      aria-labelledby="learning-details-title"
      className={styles.destinationLearningDetails}
      data-reveal-group
      data-reveal-profile="sequence"
      id="learning-steps"
    >
      <div className={styles.container} id="langkah-belajar">
          <div className={styles.destinationLearningDetailsIntro} data-reveal-item>
            <p className={styles.sectionEyebrow} data-reveal-detail>Tiga bab dalam satu course</p>
            <h2 data-reveal-detail id="learning-details-title">Setiap langkah punya tujuan yang jelas</h2>
            <p data-reveal-detail>Ikuti perjalanan course dari bahan belajar sampai hasil evaluasi.</p>
        </div>
        <div className={styles.destinationLearningTrack}>
          {[
            {
              number: "01",
              title: "Kenali materi",
              label: "Pahami sebelum mengerjakan",
              description: "Pilih course yang diikuti, baca materi yang tersedia, dan buka lampiran yang disediakan untuk mendukung pembelajaran.",
              note: "Progress materi mengikuti aktivitas pada course.",
              icon: BookOpen,
            },
            {
              number: "02",
              title: "Kerjakan tugas",
              label: "Ikuti instruksi guru",
              description: "Baca instruksi dan tenggat pada tugas, lalu kirim jawaban dengan format yang disediakan di kegiatan tersebut.",
              note: "Status pengumpulan dan feedback dapat ditinjau kembali.",
              icon: ClipboardCheck,
            },
            {
              number: "03",
              title: "Ikuti evaluasi",
              label: "Lanjutkan saat tersedia",
              description: "Buka evaluasi yang tersedia untuk akun Anda. Hasil siswa tampil setelah guru memublikasikannya.",
              note: "Ketersediaan hasil mengikuti keputusan publikasi guru.",
              icon: GraduationCap,
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <article
                className={styles.destinationLearningChapter}
                data-reveal-item
                data-reveal-from="fade"
                key={step.number}
              >
                <span className={styles.destinationLearningChapterNumber} data-reveal-detail>{step.number}</span>
                <div className={styles.destinationLearningChapterContent}>
                  <div className={styles.destinationLearningChapterSummary}>
                    <span className={styles.destinationLearningChapterIcon} data-reveal-detail>
                      <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className={styles.destinationLearningChapterTitle} data-reveal-detail>
                      <span>{step.label}</span>
                      <strong>{step.title}</strong>
                    </span>
                  </div>
                  <div className={styles.destinationLearningChapterBody}>
                    <p data-reveal-detail>{step.description}</p>
                    <span data-reveal-detail><Check size={15} aria-hidden="true" />{step.note}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function RolesPageContent() {
  return (
    <>
      <section
        aria-labelledby="roles-directory-title"
        className={styles.destinationRoles}
        data-reveal-group
        data-reveal-profile="cards"
        id="role-directory"
      >
        <div className={styles.container} id="daftar-peran">
          <div className={styles.destinationRolesHeading} data-reveal-item>
            <div>
              <p className={styles.sectionEyebrow} data-reveal-detail>Enam akses di lingkungan sekolah</p>
              <h2 className={styles.sectionTitle} data-reveal-detail id="roles-directory-title">
                Temukan ruang sesuai peran Anda
              </h2>
            </div>
            <p className={styles.sectionDescription} data-reveal-detail>
              Tanggung jawab dan penugasan menentukan fitur yang tersedia di setiap akun.
            </p>
          </div>

          <div className={styles.destinationRoleGrid}>
            {roleProfiles.map((profile, index) => {
              const Icon = roleIcons[index];
              return (
                <article
                  className={styles.destinationRoleCard}
                  data-reveal-item
                  data-reveal-from={index % 2 === 0 ? "left" : "right"}
                  key={profile.id}
                >
                  <div className={styles.destinationRoleCardTop}>
                    <span className={styles.destinationRoleNumber} data-reveal-detail>{profile.number}</span>
                    <span className={styles.destinationRoleIcon} data-reveal-detail>
                      <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className={styles.destinationRoleArea} data-reveal-detail>{profile.area}</span>
                  </div>
                  <strong data-reveal-detail>{profile.role}</strong>
                  <span className={styles.destinationRoleSummary} data-reveal-detail>{profile.description}</span>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.destinationAccessNote} data-reveal-group data-reveal-profile="closing">
        <div className={`${styles.container} ${styles.destinationAccessNoteInner}`}>
          <span className={styles.destinationAccessIcon} data-reveal-item>
            <ShieldCheck size={25} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div data-reveal-item data-reveal-from="left">
            <p className={styles.sectionEyebrow} data-reveal-detail>Akses yang bertanggung jawab</p>
            <h2 data-reveal-detail>Hak akses mengikuti penugasan sekolah</h2>
            <p data-reveal-detail>Course, materi, hasil, dan perangkat pengelolaan dibatasi mengikuti izin tiap akun.</p>
          </div>
          <Link className={styles.closingButton} data-reveal-item data-reveal-from="right" href="/help">
            Lihat panduan <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

function HelpPageContent() {
  return (
    <>
      <div id="lms-answers">
        <span aria-hidden="true" className="sr-only" id="jawaban-lms" />
        <LandingHelp />
      </div>
      <section className={styles.destinationHelpFootnote} data-reveal-group data-reveal-profile="closing">
        <div className={`${styles.container} ${styles.destinationHelpFootnoteInner}`} data-reveal-item>
          <span className={styles.destinationHelpLock} data-reveal-detail>
            <LockKeyhole size={18} aria-hidden="true" />
          </span>
          <p data-reveal-detail>Gunakan akun yang diberikan sekolah. Administrator sekolah dapat membantu memeriksa akses akun.</p>
          <Link href="/login" className={styles.destinationTextLink}>
            Ke halaman masuk <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

export function LandingSubpage({ kind }: { kind: LandingDestination }) {
  return (
    <LandingShell tone={kind === "learning" || kind === "roles" ? "light" : "dark"}>
      <DestinationHero kind={kind} />
      {kind === "about" ? <AboutPageContent /> : null}
      {kind === "learning" ? <LearningPageContent /> : null}
      {kind === "roles" ? <RolesPageContent /> : null}
      {kind === "help" ? <HelpPageContent /> : null}
    </LandingShell>
  );
}
