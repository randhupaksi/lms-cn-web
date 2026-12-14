"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardList,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { englishLearningSteps } from "../landing-content.en";
import { learningSteps } from "../landing-content";
import styles from "./landing-page.module.css";

const stepIcons: LucideIcon[] = [BookOpen, ClipboardList, GraduationCap];
const previewRows = [
  ["Bacaan utama", "Ringkasan materi", "Sumber belajar"],
  ["Petunjuk tugas", "Tenggat pengumpulan", "Jawaban Anda"],
  ["Petunjuk evaluasi", "Pertanyaan", "Hasil evaluasi"],
];
const englishPreviewRows = [
  ["Core reading", "Lesson summary", "Learning resources"],
  ["Assignment instructions", "Due date", "Your submission"],
  ["Assessment instructions", "Questions", "Assessment results"],
];

function LearningPreview({
  active,
  english,
  steps,
}: {
  active: number;
  english: boolean;
  steps: typeof learningSteps | typeof englishLearningSteps;
}) {
  const step = steps[active];
  const Icon = stepIcons[active];
  const rows = english ? englishPreviewRows : previewRows;

  return (
    <div className={styles.previewCanvas} aria-hidden="true">
      <div className={styles.previewWindowBar} data-reveal-detail>
        <span className={styles.previewWindowDots}>
          <i />
          <i />
          <i />
        </span>
        <span className={styles.previewWindowLabel}>
          {english ? "LEARNING SPACE" : "RUANG BELAJAR"}
        </span>
        <span className={styles.previewWindowMark}>CN</span>
      </div>

      <div className={styles.previewBody}>
        <div className={styles.previewAside}>
          <span className={styles.previewAsideMark} />
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className={styles.previewContent}>
          <div className={styles.previewTopline} data-reveal-detail>
            <span>{english ? "LEARNING ACTIVITY" : "KEGIATAN BELAJAR"}</span>
            <span className={styles.previewStepNumber}>{step.number}</span>
          </div>

          <div className={styles.previewFocus} data-reveal-detail>
            <span className={styles.previewFocusIcon}>
              <Icon size={22} strokeWidth={1.8} />
            </span>
            <div className={styles.previewFocusCopy}>
              <span className={styles.previewFocusTitle}>{step.title}</span>
              <span className={styles.previewFocusLine} />
            </div>
          </div>

          <div className={styles.previewRows} data-reveal-detail>
            {rows[active].map((row, index) => (
              <div className={styles.previewRow} key={row}>
                <span className={styles.previewRowIcon}>
                  {index === 0 ? <Check size={13} /> : null}
                </span>
                <span className={styles.previewRowText}>{row}</span>
                <span className={styles.previewRowAction} />
              </div>
            ))}
          </div>

          <div className={styles.previewBottomLine} data-reveal-detail>
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LearningJourney({ english = false }: { english?: boolean }) {
  const steps = english ? englishLearningSteps : learningSteps;
  const legacyStepIds = ["materi", "tugas", "evaluasi"] as const;
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const activeStep = steps[active];
  const ActiveIcon = stepIcons[active];

  useEffect(() => {
    const steps = stepRefs.current.filter((step): step is HTMLLIElement => step !== null);
    if (!steps.length) return;

    const observer = new IntersectionObserver(
      () => {
        const center = window.innerHeight / 2;
        const nextActive = steps.reduce(
          (closest, step, index) => {
            const rect = step.getBoundingClientRect();
            const inReadingBand = rect.bottom >= center - 96 && rect.top <= center + 96;
            if (!inReadingBand) return closest;

            const distance = Math.abs(rect.top + rect.height / 2 - center);
            return distance < closest.distance ? { index, distance } : closest;
          },
          { index: -1, distance: Number.POSITIVE_INFINITY },
        );

        if (nextActive.index >= 0) setActive(nextActive.index);
      },
      { rootMargin: "-32% 0px -32% 0px", threshold: 0 },
    );

    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  const handleStepClick = (event: MouseEvent<HTMLButtonElement>, index: number) => {
    setActive(index);

    // The step buttons work as a direct way to follow the same scroll story.
    // Prevent the page from jumping if the user is selecting by keyboard.
    if (event.detail === 0) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    stepRefs.current[index]?.scrollIntoView({ behavior, block: "center" });
  };

  return (
    <section
      aria-labelledby="journey-title"
      className={styles.journeySection}
      id="learning-path"
      data-nav-section
      data-reveal-group
      data-reveal-profile="sequence"
    >
      <div className={`${styles.container} ${styles.journeyGrid}`} id="alur">
        <div className={styles.journeyIntro} data-reveal-item>
          <p className={styles.sectionEyebrow} data-reveal-detail>
            {english ? "02 / Learning path" : "02 / Alur belajar"}
          </p>
          <h2 className={styles.sectionTitle} data-reveal-detail id="journey-title">
            {english
              ? "One step leads to the next"
              : "Satu langkah menuntun ke langkah berikutnya"}
          </h2>
          <p className={styles.sectionDescription} data-reveal-detail>
            {english
              ? "Materials, assignments, and assessments follow a clear learning sequence."
              : "Materi, tugas, dan evaluasi tersusun dalam satu alur yang mudah diikuti."}
          </p>

          <div
            aria-label={english ? "Learning step" : "Langkah belajar"}
            aria-valuemax={steps.length}
            aria-valuemin={1}
            aria-valuenow={active + 1}
            aria-valuetext={english
              ? `Step ${active + 1} of ${steps.length}: ${activeStep.title}`
              : `Langkah ${active + 1} dari ${steps.length}: ${activeStep.title}`}
            className={styles.journeyProgress}
            role="progressbar"
          >
            <span className={styles.journeyProgressNumber} data-reveal-detail>{activeStep.number}</span>
            <span className={styles.journeyProgressTrack} data-reveal-detail aria-hidden="true">
              <span style={{ transform: `scaleX(${(active + 1) / steps.length})` }} />
            </span>
            <span className={styles.journeyProgressTotal} data-reveal-detail>03</span>
          </div>

          <Link className={styles.journeyLogin} data-reveal-detail href="/login">
            {english ? "Sign in to LMS" : "Masuk ke LMS"} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.journeyExperience}>
          <ol
            className={styles.journeyList}
            aria-label={english ? "Choose a learning step" : "Pilih langkah belajar"}
          >
            {steps.map((step, index) => {
              const Icon = stepIcons[index];
              const selected = index === active;

              return (
                <li
                  className={`${styles.journeyItem} ${selected ? styles.journeyItemActive : ""}`}
                  id={step.id}
                  key={step.id}
                  ref={(element) => {
                    stepRefs.current[index] = element;
                  }}
                  data-reveal-item
                >
                  <span
                    aria-hidden="true"
                    className="sr-only"
                    id={legacyStepIds[index]}
                  />
                  <button
                    aria-controls="journey-preview"
                    aria-pressed={selected}
                    className={styles.journeyStepButton}
                    onClick={(event) => handleStepClick(event, index)}
                    type="button"
                  >
                    <span className={styles.journeyStepIcon} data-reveal-detail>
                      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className={styles.journeyStepCopy}>
                      <span className={styles.journeyStepNumber} data-reveal-detail>{step.number}</span>
                      <span className={styles.journeyStepTitle} data-reveal-detail>{step.title}</span>
                      <span className={styles.journeyStepDescription} data-reveal-detail>{step.description}</span>
                    </span>
                    <ArrowRight className={styles.journeyStepArrow} data-reveal-detail size={17} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>

          <div
            aria-live="polite"
            className={styles.journeyPreview}
            data-reveal-item
            id="journey-preview"
            role="region"
            aria-label={english
              ? `Preview of ${activeStep.title}`
              : `Pratinjau langkah ${activeStep.title}`}
          >
            <LearningPreview active={active} english={english} steps={steps} />
            <div className={styles.journeyPreviewCaption}>
              <span className={styles.journeyPreviewIcon} data-reveal-detail>
                <ActiveIcon size={18} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span data-reveal-detail>
                <strong>{activeStep.title}</strong>
                <span>{activeStep.description}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
