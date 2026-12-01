import styles from "./landing-page.module.css";

function Placeholder({ className = "" }: { className?: string }) {
  return <span className={`${styles.skeleton} ${className}`} />;
}

export function LandingFooterSkeleton() {
  return (
    <footer aria-hidden="true" className={styles.footer}>
      <div className={`${styles.container} ${styles.footerPanel}`}>
        <div className={styles.footerIdentity}>
          <div className={styles.footerBrand}>
            <Placeholder className={styles.skeletonFooterBrandMark} />
            <span className={styles.footerBrandCopy}>
              <Placeholder className={styles.skeletonFooterEyebrow} />
              <Placeholder className={styles.skeletonFooterBrandName} />
            </span>
          </div>
          <div className={styles.footerDescription}>
            <Placeholder className={styles.skeletonFooterDescription} />
            <Placeholder className={styles.skeletonFooterDescription} />
            <Placeholder className={styles.skeletonFooterDescriptionShort} />
          </div>
        </div>

        <div className={styles.footerColumn}>
          <Placeholder className={styles.skeletonFooterHeading} />
          <ul className={styles.footerFeatureList}>
            {[0, 1, 2].map((item) => (
              <li className={styles.footerFeatureItem} key={item}>
                <Placeholder className={styles.skeletonFooterCheck} />
                <Placeholder className={styles.skeletonFooterFeature} />
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.footerColumn}>
          <Placeholder className={styles.skeletonFooterHeading} />
          <div className={styles.footerQuickLinks}>
            {[0, 1, 2, 3].map((item) => (
              <Placeholder className={styles.skeletonFooterIconLink} key={item} />
            ))}
          </div>
          <div className={styles.footerHelpCopy}>
            <Placeholder className={styles.skeletonFooterNote} />
            <Placeholder className={styles.skeletonFooterNoteShort} />
          </div>
          <Placeholder className={styles.skeletonFooterAction} />
        </div>
      </div>

      <div className={`${styles.container} ${styles.footerBottom}`}>
        <Placeholder className={styles.skeletonFooterCopyright} />
      </div>
    </footer>
  );
}
