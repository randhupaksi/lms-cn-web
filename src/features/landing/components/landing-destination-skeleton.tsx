import type { LandingDestination } from "./landing-subpages";
import { LandingFooterSkeleton } from "./landing-footer-skeleton";
import styles from "./landing-page.module.css";

function Placeholder({ className = "" }: { className?: string }) {
  return <span className={`${styles.skeleton} ${className}`} />;
}

function LandingSkeletonHeader() {
  return (
    <header className={`${styles.header} ${styles.headerSkeleton}`}>
      <div className={`${styles.container} ${styles.headerInner}`}>
        <div className={styles.skeletonBrand}>
          <Placeholder className={styles.skeletonBrandMark} />
          <span>
            <Placeholder className={styles.skeletonBrandName} />
            <Placeholder className={styles.skeletonBrandCaption} />
          </span>
        </div>
        <div className={styles.skeletonNav}>
          {[0, 1, 2, 3, 4].map((item) => (
            <Placeholder className={item === 4 ? styles.skeletonNavItemShort : styles.skeletonNavItem} key={item} />
          ))}
        </div>
        <div className={styles.skeletonHeaderActions}>
          <Placeholder className={styles.skeletonHeaderAction} />
          <Placeholder className={styles.skeletonMenuButton} />
        </div>
      </div>
    </header>
  );
}

function DestinationArtworkSkeleton({ kind }: { kind: LandingDestination }) {
  if (kind === "about") {
    return (
      <div className={styles.destinationArtwork} aria-hidden="true">
        <div className={styles.destinationAboutVisual}>
          <span className={styles.destinationAboutOrbit} />
          <Placeholder className={styles.skeletonDestinationAboutStamp} />
          <Placeholder className={styles.skeletonDestinationAboutLabel} />
          <Placeholder className={styles.skeletonDestinationAboutTitle} />
          <Placeholder className={styles.skeletonDestinationAboutRibbon} />
          <Placeholder className={styles.skeletonDestinationAboutNote} />
        </div>
      </div>
    );
  }

  if (kind === "learning") {
    return (
      <div className={styles.destinationArtwork} aria-hidden="true">
        <div className={styles.destinationLearningMap}>
          <div className={styles.destinationLearningMapHeading}>
            <Placeholder className={styles.skeletonDestinationMapLabel} />
            <Placeholder className={styles.skeletonDestinationMapNumber} />
          </div>
          <div className={styles.destinationLearningMapRoute}>
            <i />
            <i />
            <i />
          </div>
          <ol className={styles.destinationLearningMapNodes}>
            {[0, 1, 2].map((step) => (
              <li className={styles.destinationLearningMapNode} key={step}>
                <Placeholder className={styles.skeletonDestinationMapIcon} />
                <Placeholder className={styles.skeletonDestinationMapTitle} />
                <Placeholder className={styles.skeletonDestinationMapText} />
              </li>
            ))}
          </ol>
          <Placeholder className={styles.skeletonDestinationMapFoot} />
        </div>
      </div>
    );
  }

  if (kind === "roles") {
    return (
      <div className={styles.destinationArtwork} aria-hidden="true">
        <div className={styles.destinationRolesVisual}>
          <span className={styles.destinationRolesOrbit} />
          <div className={styles.destinationRolesCore}>
            <Placeholder className={styles.skeletonDestinationRoleCoreMark} />
            <Placeholder className={styles.skeletonDestinationRoleCoreLabel} />
            <Placeholder className={styles.skeletonDestinationRoleCoreTitle} />
          </div>
          <div className={styles.destinationRolesCloud}>
            {[0, 1, 2, 3, 4, 5].map((role) => (
              <Placeholder className={styles.skeletonDestinationRoleToken} key={role} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.destinationArtwork} aria-hidden="true">
      <div className={styles.destinationHelpVisual}>
        <div className={styles.destinationHelpVisualHeading}>
          <Placeholder className={styles.skeletonDestinationHelpIcon} />
          <span>
            <Placeholder className={styles.skeletonDestinationMapLabel} />
            <Placeholder className={styles.skeletonDestinationHelpTitle} />
          </span>
        </div>
        <div className={styles.destinationHelpTopics}>
          {[0, 1, 2].map((topic) => (
            <div className={styles.destinationHelpTopic} key={topic}>
              <Placeholder className={styles.skeletonDestinationHelpNumber} />
              <Placeholder className={styles.skeletonDestinationHelpTopic} />
              <Placeholder className={styles.skeletonDestinationHelpArrow} />
            </div>
          ))}
        </div>
        <Placeholder className={styles.skeletonDestinationMapFoot} />
      </div>
    </div>
  );
}

function DestinationHeroSkeleton({ kind }: { kind: LandingDestination }) {
  return (
    <section className={styles.destinationHero} data-destination-kind={kind}>
      <div className={styles.heroBackdrop} aria-hidden="true">
        <span className={styles.heroBackdropGlow} />
      </div>
      <div className={`${styles.container} ${styles.destinationHeroInner}`}>
        <div className={styles.destinationHeroCopy}>
          <Placeholder className={styles.skeletonEyebrow} />
          <Placeholder className={styles.skeletonDestinationTitle} />
          <Placeholder className={styles.skeletonDestinationTitleShort} />
          <Placeholder className={styles.skeletonDestinationText} />
          <Placeholder className={styles.skeletonDestinationTextShort} />
          <div className={styles.skeletonDestinationActions}>
            <Placeholder className={styles.skeletonButton} />
            <Placeholder className={styles.skeletonTextLink} />
          </div>
          <Placeholder className={styles.skeletonDestinationTrail} />
        </div>
        <DestinationArtworkSkeleton kind={kind} />
      </div>
    </section>
  );
}

function AboutSkeleton() {
  return (
    <>
      <section className={styles.destinationFoundation}>
        <div className={styles.container}>
          <div className={styles.destinationSectionHeading}>
            <Placeholder className={styles.skeletonSectionEyebrow} />
            <Placeholder className={styles.skeletonSectionTitle} />
            <Placeholder className={styles.skeletonSectionText} />
          </div>
          <div className={styles.destinationManifest}>
            <Placeholder className={styles.skeletonDestinationManifest} />
            <div className={styles.destinationPrinciples}>
              {[0, 1, 2].map((item) => (
                <div className={styles.destinationPrinciple} key={item}>
                  <div className={styles.destinationPrincipleSummary}>
                    <Placeholder className={styles.skeletonRoleNumber} />
                    <Placeholder className={styles.skeletonRoleIcon} />
                    <span className={styles.skeletonRoleCopy}>
                      <Placeholder className={styles.skeletonJourneyTitle} />
                      <Placeholder className={styles.skeletonSectionText} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={styles.destinationScope}>
        <div className={styles.container}>
          <div className={styles.destinationScopeHeading}>
            <Placeholder className={styles.skeletonSectionEyebrow} />
            <Placeholder className={styles.skeletonSectionTitle} />
          </div>
          <div className={styles.destinationScopeList}>
            {[0, 1, 2].map((item) => (
              <div className={styles.destinationScopeItem} key={item}>
                <Placeholder className={styles.skeletonDestinationScopeLetter} />
                <Placeholder className={styles.skeletonRoleIcon} />
                <span className={styles.skeletonRoleCopy}>
                  <Placeholder className={styles.skeletonJourneyTitle} />
                  <Placeholder className={styles.skeletonSectionText} />
                  <Placeholder className={styles.skeletonSectionTextShort} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function LearningSkeleton() {
  return (
    <>
      <section className={styles.destinationLearningDetails}>
        <div className={styles.container}>
          <div className={styles.destinationLearningDetailsIntro}>
            <Placeholder className={styles.skeletonSectionEyebrow} />
            <Placeholder className={styles.skeletonSectionTitle} />
            <Placeholder className={styles.skeletonSectionText} />
          </div>
          <div className={styles.destinationLearningTrack}>
            {[0, 1, 2].map((step) => (
              <div className={styles.destinationLearningChapter} key={step}>
                <Placeholder className={styles.skeletonDestinationChapterNumber} />
                <div className={styles.destinationLearningChapterContent}>
                  <div className={styles.destinationLearningChapterSummary}>
                    <Placeholder className={styles.skeletonRoleIcon} />
                    <span className={styles.skeletonRoleCopy}>
                      <Placeholder className={styles.skeletonSectionEyebrow} />
                      <Placeholder className={styles.skeletonJourneyTitle} />
                    </span>
                  </div>
                  <div className={styles.destinationLearningChapterBody}>
                    <Placeholder className={styles.skeletonSectionText} />
                    <Placeholder className={styles.skeletonSectionTextShort} />
                    <Placeholder className={styles.skeletonDestinationChapterNote} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function RolesSkeleton() {
  return (
    <>
      <section className={styles.destinationRoles}>
        <div className={styles.container}>
          <div className={styles.destinationRolesHeading}>
            <div>
              <Placeholder className={styles.skeletonSectionEyebrow} />
              <Placeholder className={styles.skeletonSectionTitle} />
            </div>
            <Placeholder className={styles.skeletonSectionText} />
          </div>
          <div className={styles.destinationRoleGrid}>
            {[0, 1, 2, 3, 4, 5].map((role) => (
              <div className={styles.destinationRoleCard} key={role}>
                <div className={styles.destinationRoleCardTop}>
                  <Placeholder className={styles.skeletonRoleNumber} />
                  <Placeholder className={styles.skeletonRoleIcon} />
                  <Placeholder className={styles.skeletonRoleArea} />
                </div>
                <Placeholder className={styles.skeletonJourneyTitle} />
                <Placeholder className={styles.skeletonSectionText} />
                <Placeholder className={styles.skeletonSectionTextShort} />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={styles.destinationAccessNote}>
        <div className={`${styles.container} ${styles.destinationAccessNoteInner}`}>
          <Placeholder className={styles.skeletonRoleIcon} />
          <span className={styles.skeletonRoleCopy}>
            <Placeholder className={styles.skeletonSectionTitle} />
            <Placeholder className={styles.skeletonSectionText} />
          </span>
          <Placeholder className={styles.skeletonButton} />
        </div>
      </section>
    </>
  );
}

function HelpSkeleton() {
  return (
    <>
      <section className={styles.helpSection}>
        <div className={styles.container}>
          <div className={styles.helpHeading}>
            <Placeholder className={styles.skeletonSectionEyebrow} />
            <Placeholder className={styles.skeletonHelpTitle} />
            <Placeholder className={styles.skeletonSectionText} />
          </div>
          <div className={styles.helpGrid}>
            <div className={styles.helpCard}>
              <Placeholder className={styles.skeletonHelpEyebrow} />
              <Placeholder className={styles.skeletonHelpTitle} />
              <Placeholder className={styles.skeletonHelpText} />
              <Placeholder className={styles.skeletonHelpTextShort} />
              <Placeholder className={styles.skeletonHelpButton} />
              <Placeholder className={styles.skeletonHelpNote} />
            </div>
            <div className={styles.faqList}>
              {[0, 1, 2, 3].map((item) => (
                <div className={styles.faqItem} key={item}>
                  <div className={styles.faqSummary}>
                    <Placeholder className={styles.skeletonFaqNumber} />
                    <Placeholder className={styles.skeletonFaqQuestion} />
                    <Placeholder className={styles.skeletonFaqToggle} />
                  </div>
                  {item === 0 ? (
                    <div className={styles.faqAnswer}>
                      <Placeholder className={styles.skeletonFaqAnswer} />
                      <Placeholder className={styles.skeletonFaqAnswerShort} />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={styles.destinationHelpFootnote}>
        <div className={`${styles.container} ${styles.destinationHelpFootnoteInner}`}>
          <Placeholder className={styles.skeletonHelpNote} />
          <Placeholder className={styles.skeletonTextLink} />
        </div>
      </section>
    </>
  );
}

export function LandingDestinationSkeleton({ kind }: { kind: LandingDestination }) {
  return (
    <div
      className={styles.page}
      aria-busy="true"
      data-landing-root
      data-landing-tone={kind === "learning" || kind === "roles" ? "light" : "dark"}
    >
      <p className="sr-only" role="status">
        Memuat halaman {kind === "about" ? "tentang LMS" : kind === "learning" ? "alur belajar" : kind === "roles" ? "akses peran" : "bantuan"}.
      </p>
      <div aria-hidden="true">
        <LandingSkeletonHeader />
        <main>
          <DestinationHeroSkeleton kind={kind} />
          {kind === "about" ? <AboutSkeleton /> : null}
          {kind === "learning" ? <LearningSkeleton /> : null}
          {kind === "roles" ? <RolesSkeleton /> : null}
          {kind === "help" ? <HelpSkeleton /> : null}
        </main>
        <LandingFooterSkeleton />
      </div>
    </div>
  );
}
