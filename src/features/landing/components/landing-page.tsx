import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  LockKeyhole,
  School,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { englishLearningSteps, englishRoleGroups } from "../landing-content.en";
import { learningSteps, roleGroups } from "../landing-content";
import { LearningJourney } from "./learning-journey";
import { LandingShell } from "./landing-shell";
import styles from "./landing-page.module.css";

const journeyIcons = [BookOpen, ClipboardList, GraduationCap];
const roleIcons = [BookOpen, ClipboardList, School];

function HeroIllustration({ english }: { english: boolean }) {
  const steps = english ? englishLearningSteps : learningSteps;

  return (
    <div className={styles.heroIllustration} aria-hidden="true" data-hero-art>
      <span className={styles.heroOrbit} data-hero-art-orbit />
      <span className={styles.heroOrbitSmall} />
      <span className={styles.heroOrbitDot} />
      <span className={styles.heroArtCross} />
      <span className={styles.heroArtSeal}>
        <BrandMark size={64} />
      </span>

      <div className={styles.heroBoardShadow} />
      <div className={styles.heroBoard}>
        <div className={styles.heroBoardHeader} data-hero-art-detail>
          <span className={styles.windowDots} data-hero-art-detail>
            <i />
            <i />
            <i />
          </span>
          <span className={styles.heroBoardLabel} data-hero-art-detail>
            {english ? "CITRA NEGARA · LEARNING SPACE" : "CITRA NEGARA · RUANG BELAJAR"}
          </span>
          <span data-hero-art-detail><BrandMark size={23} /></span>
        </div>

        <div className={styles.heroBoardWelcome} data-hero-art-detail>
          <span className={styles.heroBoardWelcomeIcon} data-hero-art-detail>
            <BookOpen size={22} strokeWidth={1.7} />
          </span>
          <span className={styles.heroBoardWelcomeCopy} data-hero-art-detail>
            <span>{english ? "Welcome to" : "Selamat datang di"}</span>
            <strong>{english ? "Learning portal" : "Portal pembelajaran"}</strong>
          </span>
          <span className={styles.heroBoardWelcomeMark} data-hero-art-detail>
            <Check size={14} strokeWidth={2.4} />
          </span>
        </div>

        <div className={styles.heroBoardBody}>
          <div className={styles.heroBoardMain} data-hero-art-detail>
            <span className={styles.heroBoardEyebrow} data-hero-art-detail>
              {english ? "LEARNING PATH" : "JEJAK BELAJAR"}
            </span>
            <div className={styles.heroBoardPath}>
              {steps.map((step, index) => {
                const Icon = journeyIcons[index];
                return (
                  <div className={styles.heroBoardStep} data-hero-art-detail key={step.id}>
                    <span className={styles.heroBoardStepIcon} data-hero-art-detail>
                      <Icon size={17} strokeWidth={1.8} />
                    </span>
                    <span className={styles.heroBoardStepCopy} data-hero-art-detail>
                      <strong>{step.title}</strong>
                      <span />
                    </span>
                    {index < steps.length - 1 ? (
                      <span className={styles.heroBoardConnector} data-hero-art-detail />
                    ) : (
                      <span className={styles.heroBoardDone} data-hero-art-detail>
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.heroBoardAside} data-hero-art-detail>
          <span className={styles.heroBoardAsideLabel} data-hero-art-detail>
            {english ? "ONE ACCOUNT" : "SATU AKUN"}
          </span>
          <span className={styles.heroBoardAsideShape} data-hero-art-detail>
              <BrandMark size={48} />
            </span>
          <span className={styles.heroBoardAsideLine} data-hero-art-detail />
          <span className={styles.heroBoardAsideLineShort} data-hero-art-detail />
          <span className={styles.heroBoardAsidePill} data-hero-art-detail>
            {english ? "Access by role" : "Akses sesuai peran"}
          </span>
          </div>
        </div>

        <div className={styles.heroBoardFooter} data-hero-art-detail>
          <span data-hero-art-detail>{english ? "Materials" : "Materi"}</span>
          <span data-hero-art-detail />
          <span data-hero-art-detail>{english ? "Assignments" : "Tugas"}</span>
          <span data-hero-art-detail />
          <span data-hero-art-detail>{english ? "Assessments" : "Evaluasi"}</span>
        </div>
      </div>

      <div className={`${styles.heroFloatCard} ${styles.heroFloatCardTop}`} data-hero-art-detail>
        <span className={styles.heroFloatIcon}>
          <BookOpen size={17} aria-hidden="true" />
        </span>
        <span>{english ? "Materials" : "Materi"}</span>
      </div>
      <div className={`${styles.heroFloatCard} ${styles.heroFloatCardBottom}`} data-hero-art-detail>
        <span className={styles.heroFloatIconAlt}>
          <GraduationCap size={17} aria-hidden="true" />
        </span>
        <span>{english ? "Assessments" : "Evaluasi"}</span>
      </div>
    </div>
  );
}

function StoryWindows({ english }: { english: boolean }) {
  return (
    <div className={styles.storyWindows} aria-hidden="true">
      <div className={`${styles.storyWindow} ${styles.storyWindowLeft}`} data-reveal-item>
        <div className={styles.storyWindowTop} data-reveal-detail>
          <span className={styles.storyWindowIcon} data-reveal-detail>
            <BookOpen size={16} />
          </span>
          <span className={styles.storyWindowLine} data-reveal-detail />
        </div>
        <span className={styles.storyWindowTitle} data-reveal-detail>
          {english ? "Materials" : "Materi"}
        </span>
        <span className={styles.storyWindowText} data-reveal-detail />
        <span className={styles.storyWindowTextShort} data-reveal-detail />
      </div>

      <div className={`${styles.storyWindow} ${styles.storyWindowRight}`} data-reveal-item>
        <div className={styles.storyWindowTop} data-reveal-detail>
          <span className={styles.storyWindowIconAlt} data-reveal-detail>
            <ClipboardList size={16} />
          </span>
          <span className={styles.storyWindowLine} data-reveal-detail />
        </div>
        <span className={styles.storyWindowTitle} data-reveal-detail>
          {english ? "Assignments" : "Tugas"}
        </span>
        <span className={styles.storyWindowTask} data-reveal-detail>
          <i data-reveal-detail />
          <span data-reveal-detail />
        </span>
        <span className={styles.storyWindowTask} data-reveal-detail>
          <i data-reveal-detail />
          <span data-reveal-detail />
        </span>
        <span className={styles.storyWindowTask} data-reveal-detail>
          <i data-reveal-detail />
          <span data-reveal-detail />
        </span>
      </div>

      <div className={`${styles.storyWindow} ${styles.storyWindowBottom}`} data-reveal-item>
        <div className={styles.storyWindowTop} data-reveal-detail>
          <span className={styles.storyWindowIconGreen} data-reveal-detail>
            <GraduationCap size={16} />
          </span>
          <span className={styles.storyWindowLine} data-reveal-detail />
        </div>
        <span className={styles.storyWindowTitle} data-reveal-detail>
          {english ? "Assessments" : "Evaluasi"}
        </span>
        <span className={styles.storyWindowChips} data-reveal-detail>
          <i data-reveal-detail />
          <i data-reveal-detail />
          <i data-reveal-detail />
        </span>
      </div>
    </div>
  );
}

function IntroStory({ english }: { english: boolean }) {
  return (
    <section
      aria-labelledby="story-title"
      className={styles.storySection}
      id="about"
      data-reveal-group
      data-reveal-profile="editorial"
    >
      <div className={styles.container} id="tentang">
        <div className={styles.storyHeading} data-reveal-item>
          <p className={styles.sectionEyebrow} data-reveal-detail>
            {english ? "01 / Learning space" : "01 / Ruang belajar"}
          </p>
          <span className={styles.storyHeadingMark} data-reveal-detail aria-hidden="true">
            <BrandMark size={24} />
          </span>
        </div>

        <div className={styles.storyScene}>
          <StoryWindows english={english} />
          <article className={styles.storyCard} data-reveal-item>
            <p className={styles.storyCardLabel} data-reveal-detail>Citra Negara · LMS</p>
            <h2 data-reveal-detail id="story-title">
              {english
                ? "From the first lesson to assessment, every step stays connected"
                : "Dari pelajaran pertama hingga evaluasi, alurnya tetap tersambung"}
            </h2>
            <p data-reveal-detail>
              {english
                ? "Open learning materials, complete assignments, and review assessments in one portal. The activities you see follow the access assigned to your school account."
                : "Buka materi, ikuti tugas, lalu tinjau evaluasi melalui portal yang sama. Tampilan dan kegiatan mengikuti akses akun sekolah Anda."}
            </p>
            <a className={styles.storyLink} data-reveal-detail href="#learning-path">
              {english ? "Explore the learning path" : "Kenali alur belajar"} <ArrowRight size={17} aria-hidden="true" />
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}

function RoleStory({ english }: { english: boolean }) {
  const groups = english ? englishRoleGroups : roleGroups;
  return (
    <section
      aria-labelledby="roles-title"
      className={styles.rolesSection}
      id="roles"
      data-reveal-group
      data-reveal-profile="cards"
    >
      <div className={`${styles.container} ${styles.rolesGrid}`} id="peran">
        <div className={styles.rolesIntro} data-reveal-item>
          <p className={styles.sectionEyebrow} data-reveal-detail>
            {english ? "03 / School access" : "03 / Akses sekolah"}
          </p>
          <h2 className={styles.sectionTitle} data-reveal-detail id="roles-title">
            {english ? "One portal, a space for every role" : "Satu portal, ruang yang sesuai peran"}
          </h2>
          <p className={styles.sectionDescription} data-reveal-detail>
            {english
              ? "Each account sees the activities and tools available to its school-assigned role."
              : "Setiap akun melihat kegiatan dan perangkat sesuai akses yang diberikan sekolah."}
          </p>
          <div className={styles.rolesWatermark} aria-hidden="true">
            <BrandMark size={144} />
          </div>
        </div>

        <div className={styles.roleCards}>
          {groups.map((group, index) => {
            const Icon = roleIcons[index];
            return (
              <details
                className={styles.roleCard}
                key={group.id}
                name="school-roles"
                open={index === 0}
                data-reveal-item
              >
                <summary data-reveal-detail>
                  <span className={styles.roleCardNumber} data-reveal-detail>{group.number}</span>
                  <span className={styles.roleCardIcon} data-reveal-detail>
                    <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className={styles.roleCardCopy} data-reveal-detail>
                    <strong data-reveal-detail>{group.title}</strong>
                    <span data-reveal-detail>{group.description}</span>
                  </span>
                  <ChevronDown className={styles.roleCardChevron} data-reveal-detail size={19} aria-hidden="true" />
                </summary>
                <ul
                  className={styles.roleTags}
                  aria-label={english ? `Roles for ${group.title}` : `Peran untuk ${group.title}`}
                >
                  {group.roles.map((role) => (
                    <li data-reveal-detail key={role}>{role}</li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ClosingStory({ english }: { english: boolean }) {
  return (
    <section
      aria-labelledby="closing-title"
      className={styles.closingSection}
      data-closing-section
    >
      <div className={styles.closingArtwork} aria-hidden="true">
        <span className={styles.closingOrbit} data-closing-orbit>
          <span />
          <span />
          <span />
          <i />
        </span>
      </div>
      <div className={`${styles.container} ${styles.closingInner}`} data-reveal-group data-reveal-profile="closing">
        <span className={styles.closingMark} data-reveal-item>
          <BrandMark size={54} />
        </span>
        <p className={styles.closingEyebrow} data-reveal-item>
          {english ? "The Citra Negara learning space" : "Ruang belajar Citra Negara"}
        </p>
        <h2 id="closing-title" data-reveal-item>
          {english ? "Keep your learning moving" : "Lanjutkan langkah belajar Anda"}
        </h2>
        <p className={styles.closingDescription} data-reveal-item>
          {english
            ? "Sign in with the NIS, NIP, or username registered to your school account."
            : "Masuk menggunakan NIS, NIP, atau username yang telah terdaftar."}
        </p>
        <div className={styles.closingActions} data-reveal-item>
          <Link className={styles.closingButton} data-reveal-detail="fade" href="/login">
            <span data-reveal-detail="fade">{english ? "Sign in to LMS" : "Masuk ke LMS"}</span>
            <ArrowRight data-reveal-detail="fade" size={18} aria-hidden="true" />
          </Link>
          <a className={styles.closingSecondary} data-reveal-detail="fade" href="#learning-path">
            <span data-reveal-detail="fade">{english ? "View learning path" : "Lihat alur"}</span>
            <ArrowDown data-reveal-detail="fade" size={16} aria-hidden="true" />
          </a>
        </div>
        <p className={styles.closingNote} data-reveal-item>
          <LockKeyhole data-reveal-detail size={14} aria-hidden="true" />
          {english ? "Use the account provided by your school" : "Gunakan akun yang diberikan sekolah"}
        </p>
      </div>
    </section>
  );
}

export function LandingPage() {
  const english = true;
  const steps = english ? englishLearningSteps : learningSteps;

  return (
    <LandingShell english={english}>
      <section
        aria-labelledby="landing-title"
        className={styles.hero}
        data-hero-section
        id="home"
      >
        <div className={styles.heroBackdrop} aria-hidden="true">
          <span className={styles.heroBackdropGlow} />
        </div>

        <div className={`${styles.container} ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <p className={styles.heroEyebrow} data-hero-kicker>
              <span className={styles.heroEyebrowDot} aria-hidden="true" />
              {english ? "Citra Negara learning portal" : "Portal pembelajaran Citra Negara"}
            </p>
            <h1 className={styles.heroTitle} id="landing-title">
              <span className={styles.heroTitleLine} data-hero-line>
                <span>{english ? "Learn and grow" : "Belajar tumbuh"}</span>
              </span>
              <span className={styles.heroTitleLine} data-hero-line>
                <span className={styles.heroTitleAccent}>{english ? "in one shared space" : "di satu ruang"}</span>
              </span>
            </h1>
            <p className={styles.heroDescription} data-hero-description>
              {english
                ? "Find your learning materials, track assignments, and take assessments in one portal shaped around your school role."
                : "Buka materi, periksa tugas, dan ikuti evaluasi dalam satu portal yang mengikuti peran Anda."}
            </p>
            <div className={styles.heroActions} data-hero-actions>
              <Link className={styles.primaryButton} href="/login">
                <span data-hero-action-detail>{english ? "Sign in to LMS" : "Masuk ke LMS"}</span>
                <ArrowRight data-hero-action-detail size={18} aria-hidden="true" />
              </Link>
              <a className={styles.secondaryLink} href="#about">
                <span data-hero-action-detail>
                  {english ? "Explore the learning space" : "Kenali ruang belajar"}
                </span>
                <ArrowDown data-hero-action-detail size={16} aria-hidden="true" />
              </a>
            </div>
            <p className={styles.heroAccountNote}>
              <LockKeyhole data-hero-account-detail size={14} aria-hidden="true" />
              <span data-hero-account-detail>
                {english ? "Use the account provided by your school" : "Gunakan akun yang diberikan sekolah"}
              </span>
            </p>
          </div>

          <HeroIllustration english={english} />

          <div className={styles.heroSequence}>
            <p className={styles.heroSequenceLabel}>
              {english ? "Your learning path" : "Ikuti jejak belajar"}
            </p>
            <div className={styles.heroSequenceItems}>
              {steps.map((step, index) => (
                <a
                  className={styles.heroSequenceItem}
                  data-hero-sequence-item
                  href={`#${step.id}`}
                  key={step.id}
                >
                  <span data-hero-sequence-detail>{step.number}</span>
                  <strong data-hero-sequence-detail>{step.title}</strong>
                {index < steps.length - 1 ? (
                    <span className={styles.heroSequenceDivider} data-hero-sequence-detail aria-hidden="true" />
                  ) : (
                    <ArrowDown data-hero-sequence-detail size={15} aria-hidden="true" />
                  )}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <IntroStory english={english} />
      <LearningJourney english={english} />
      <RoleStory english={english} />
      <ClosingStory english={english} />
    </LandingShell>
  );
}
