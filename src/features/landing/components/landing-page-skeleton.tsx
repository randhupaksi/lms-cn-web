import styles from "./landing-page.module.css";
import { LandingFooterSkeleton } from "./landing-footer-skeleton";

function Placeholder({ className = "" }: { className?: string }) {
  return <span className={`${styles.skeleton} ${className}`} />;
}

export function LandingPageSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" lang="en">
      <p className="sr-only" role="status">
        Loading the Citra Negara LMS homepage.
      </p>

      <div aria-hidden="true">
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
              <Placeholder className={styles.skeletonNavItem} />
              <Placeholder className={styles.skeletonNavItem} />
              <Placeholder className={styles.skeletonNavItem} />
              <Placeholder className={styles.skeletonNavItem} />
              <Placeholder className={styles.skeletonNavItemShort} />
            </div>
            <div className={styles.skeletonHeaderActions}>
              <Placeholder className={styles.skeletonHeaderAction} />
              <Placeholder className={styles.skeletonMenuButton} />
            </div>
          </div>
        </header>

        <main>
          <section className={styles.hero}>
            <div className={styles.heroBackdrop}>
              <span className={styles.heroBackdropGlow} />
            </div>
            <div className={`${styles.container} ${styles.heroInner}`}>
              <div className={styles.skeletonHeroCopy}>
                <Placeholder className={styles.skeletonEyebrow} />
                <Placeholder className={styles.skeletonTitleLine} />
                <Placeholder className={styles.skeletonTitleLineShort} />
                <Placeholder className={styles.skeletonLead} />
                <Placeholder className={styles.skeletonLeadShort} />
                <div className={styles.skeletonActions}>
                  <Placeholder className={styles.skeletonButton} />
                  <Placeholder className={styles.skeletonTextLink} />
                </div>
                <Placeholder className={styles.skeletonAccountNote} />
              </div>

              <div className={styles.heroIllustration}>
                <span className={styles.heroOrbit} />
                <span className={styles.heroOrbitSmall} />
                <span className={styles.heroArtSeal}>
                  <Placeholder className={styles.skeletonArtSeal} />
                </span>
                <span className={styles.heroBoardShadow} />
                <div className={styles.heroBoard}>
                  <div className={styles.heroBoardHeader}>
                    <Placeholder className={styles.skeletonWindowDots} />
                    <Placeholder className={styles.skeletonBoardLabel} />
                    <Placeholder className={styles.skeletonBrandMarkSmall} />
                  </div>
                  <div className={styles.heroBoardWelcome}>
                    <Placeholder className={styles.skeletonBoardIcon} />
                    <span className={styles.skeletonBoardWelcomeCopy}>
                      <Placeholder className={styles.skeletonBoardLineShort} />
                      <Placeholder className={styles.skeletonBoardLine} />
                    </span>
                    <Placeholder className={styles.skeletonBoardCheck} />
                  </div>
                  <div className={styles.heroBoardBody}>
                    <div className={styles.heroBoardMain}>
                      <Placeholder className={styles.skeletonBoardLabel} />
                      <div className={styles.heroBoardPath}>
                        {[0, 1, 2].map((step) => (
                          <div className={styles.heroBoardStep} key={step}>
                            <Placeholder className={styles.skeletonStepIcon} />
                            <Placeholder className={styles.skeletonStepTitle} />
                            {step < 2 ? (
                              <Placeholder className={styles.skeletonBoardConnector} />
                            ) : (
                              <Placeholder className={styles.skeletonBoardCheck} />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className={styles.heroBoardAside}>
                      <Placeholder className={styles.skeletonBoardLabel} />
                      <Placeholder className={styles.skeletonAsideMark} />
                      <Placeholder className={styles.skeletonAsideLine} />
                      <Placeholder className={styles.skeletonAsideLineShort} />
                      <Placeholder className={styles.skeletonAsidePill} />
                    </div>
                  </div>
                  <div className={styles.heroBoardFooter}>
                    <Placeholder className={styles.skeletonFooterStep} />
                    <Placeholder className={styles.skeletonFooterStep} />
                    <Placeholder className={styles.skeletonFooterStep} />
                  </div>
                </div>
                <Placeholder className={`${styles.skeletonFloatCard} ${styles.skeletonFloatTop}`} />
                <Placeholder className={`${styles.skeletonFloatCard} ${styles.skeletonFloatBottom}`} />
              </div>

              <div className={styles.heroSequence}>
                <Placeholder className={styles.skeletonSequenceLabel} />
                <div className={styles.heroSequenceItems}>
                  {[0, 1, 2].map((step) => (
                    <Placeholder className={styles.skeletonSequenceItem} key={step} />
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className={styles.storySection}>
            <div className={styles.container}>
              <div className={styles.storyHeading}>
                <Placeholder className={styles.skeletonSectionEyebrow} />
                <Placeholder className={styles.skeletonStoryHeadingMark} />
              </div>
              <div className={styles.storyScene}>
                <div className={styles.storyWindows}>
                  {[0, 1, 2].map((window) => (
                    <div className={styles.storyWindow} key={window}>
                      <Placeholder className={styles.skeletonBoardIcon} />
                      <Placeholder className={styles.skeletonBoardLine} />
                      <Placeholder className={styles.skeletonBoardLineShort} />
                    </div>
                  ))}
                </div>
                <article className={styles.storyCard}>
                  <Placeholder className={styles.skeletonStoryLabel} />
                  <Placeholder className={styles.skeletonStoryTitle} />
                  <Placeholder className={styles.skeletonStoryTitleShort} />
                  <Placeholder className={styles.skeletonSectionText} />
                  <Placeholder className={styles.skeletonSectionTextShort} />
                  <Placeholder className={styles.skeletonStoryLink} />
                </article>
              </div>
            </div>
          </section>

          <section className={styles.journeySection}>
            <div className={`${styles.container} ${styles.journeyGrid}`}>
              <div className={styles.journeyIntro}>
                <Placeholder className={styles.skeletonSectionEyebrow} />
                <Placeholder className={styles.skeletonSectionTitle} />
                <Placeholder className={styles.skeletonSectionText} />
                <Placeholder className={styles.skeletonSectionTextShort} />
                <Placeholder className={styles.skeletonProgress} />
                <Placeholder className={styles.skeletonButton} />
              </div>
              <div className={styles.journeyExperience}>
                <ol className={styles.journeyList}>
                  {[0, 1, 2].map((step) => (
                    <li className={styles.journeyItem} key={step}>
                      <div className={styles.journeyStepButton}>
                        <Placeholder className={styles.skeletonStepIcon} />
                        <span className={styles.skeletonJourneyCopy}>
                          <Placeholder className={styles.skeletonJourneyTitle} />
                          <Placeholder className={styles.skeletonSectionText} />
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className={styles.journeyPreview}>
                  <div className={styles.previewCanvas}>
                    <div className={styles.previewWindowBar}>
                      <Placeholder className={styles.skeletonWindowDots} />
                      <Placeholder className={styles.skeletonBoardLabel} />
                      <Placeholder className={styles.skeletonBrandMarkSmall} />
                    </div>
                    <div className={styles.previewBody}>
                      <Placeholder className={styles.skeletonPreviewAside} />
                      <div className={styles.previewContent}>
                        <Placeholder className={styles.skeletonBoardLabel} />
                        <Placeholder className={styles.skeletonPreviewFocus} />
                        {[0, 1, 2].map((row) => (
                          <Placeholder className={styles.skeletonPreviewRow} key={row} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <Placeholder className={styles.skeletonPreviewCaption} />
                </div>
              </div>
            </div>
          </section>

          <section className={styles.rolesSection}>
            <div className={`${styles.container} ${styles.rolesGrid}`}>
              <div className={styles.rolesIntro}>
                <Placeholder className={styles.skeletonSectionEyebrow} />
                <Placeholder className={styles.skeletonSectionTitle} />
                <Placeholder className={styles.skeletonSectionText} />
                <Placeholder className={styles.skeletonSectionTextShort} />
              </div>
              <div className={styles.roleCards}>
                {[0, 1, 2].map((role) => (
                  <div className={styles.roleCard} key={role}>
                    <div className={styles.roleCardSummary}>
                      <Placeholder className={styles.skeletonRoleNumber} />
                      <Placeholder className={styles.skeletonRoleIcon} />
                      <span className={styles.skeletonRoleCopy}>
                        <Placeholder className={styles.skeletonJourneyTitle} />
                        <Placeholder className={styles.skeletonSectionText} />
                      </span>
                      <Placeholder className={styles.skeletonStepChevron} />
                    </div>
                    <div className={styles.skeletonRoles}>
                      {[0, 1].map((tag) => (
                        <Placeholder className={styles.skeletonRole} key={tag} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className={styles.closingSection}>
            <div className={styles.closingArtwork}>
              <span className={styles.closingOrbit}>
                <span />
                <span />
                <span />
              </span>
            </div>
            <div className={`${styles.container} ${styles.closingInner}`}>
              <Placeholder className={styles.skeletonClosingMark} />
              <Placeholder className={styles.skeletonClosingEyebrow} />
              <Placeholder className={styles.skeletonClosingTitle} />
              <Placeholder className={styles.skeletonClosingText} />
              <Placeholder className={styles.skeletonClosingButton} />
              <Placeholder className={styles.skeletonAccountNote} />
            </div>
          </section>
        </main>

        <LandingFooterSkeleton />
      </div>
    </div>
  );
}
