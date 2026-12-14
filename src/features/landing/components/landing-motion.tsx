"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const REPLAY_ACTIONS = "play none none reverse";
const COMPACT_VIEWPORT = "(max-width: 767px)";

type RevealProfile = "editorial" | "sequence" | "cards" | "faq" | "closing" | "footer";

type RevealTiming = {
  start: string;
  itemDuration: number;
  detailDuration: number;
  detailStagger: number;
  detailOverlap: number;
};

// Section reveal timings keep dense cards and short CTAs balanced at each viewport size.
const REVEAL_TIMINGS: Record<RevealProfile, { desktop: RevealTiming; compact: RevealTiming }> = {
  editorial: {
    desktop: { start: "top 88%", itemDuration: 0.56, detailDuration: 0.36, detailStagger: 0.045, detailOverlap: 0.16 },
    compact: { start: "top 84%", itemDuration: 0.46, detailDuration: 0.3, detailStagger: 0.032, detailOverlap: 0.13 },
  },
  sequence: {
    desktop: { start: "top 88%", itemDuration: 0.5, detailDuration: 0.33, detailStagger: 0.04, detailOverlap: 0.16 },
    compact: { start: "top 84%", itemDuration: 0.42, detailDuration: 0.28, detailStagger: 0.03, detailOverlap: 0.13 },
  },
  cards: {
    desktop: { start: "top 86%", itemDuration: 0.48, detailDuration: 0.3, detailStagger: 0.032, detailOverlap: 0.18 },
    compact: { start: "top 82%", itemDuration: 0.4, detailDuration: 0.25, detailStagger: 0.024, detailOverlap: 0.14 },
  },
  faq: {
    desktop: { start: "top 86%", itemDuration: 0.46, detailDuration: 0.28, detailStagger: 0.028, detailOverlap: 0.16 },
    compact: { start: "top 82%", itemDuration: 0.38, detailDuration: 0.23, detailStagger: 0.022, detailOverlap: 0.13 },
  },
  closing: {
    desktop: { start: "top 88%", itemDuration: 0.44, detailDuration: 0.27, detailStagger: 0.024, detailOverlap: 0.17 },
    compact: { start: "top 84%", itemDuration: 0.38, detailDuration: 0.22, detailStagger: 0.02, detailOverlap: 0.14 },
  },
  footer: {
    desktop: { start: "top 90%", itemDuration: 0.4, detailDuration: 0.25, detailStagger: 0.022, detailOverlap: 0.16 },
    compact: { start: "top 86%", itemDuration: 0.34, detailDuration: 0.2, detailStagger: 0.018, detailOverlap: 0.12 },
  },
};

function getRevealOrigin(item: HTMLElement, index: number, isCompactViewport: boolean) {
  const direction = item.dataset.revealFrom ?? ["up", "left", "right"][index % 3];
  const horizontalDistance = isCompactViewport ? 16 : 28;

  if (direction === "fade") return { autoAlpha: 0 };
  if (direction === "left") return { autoAlpha: 0, x: -horizontalDistance, y: isCompactViewport ? 5 : 8, rotation: isCompactViewport ? -0.5 : -1.2 };
  if (direction === "right") return { autoAlpha: 0, x: horizontalDistance, y: isCompactViewport ? 5 : 8, rotation: isCompactViewport ? 0.5 : 1.2 };
  if (direction === "scale") return { autoAlpha: 0, y: isCompactViewport ? 10 : 14, scale: isCompactViewport ? 0.97 : 0.94 };
  return { autoAlpha: 0, y: isCompactViewport ? 16 : 22, scale: 0.985 };
}

function createSectionReveals(root: HTMLElement, isCompactViewport: boolean) {
  gsap.utils.toArray<HTMLElement>("[data-reveal-group]", root).forEach((group) => {
    const items = gsap
      .utils.toArray<HTMLElement>("[data-reveal-item]", group)
      .filter((item) => item.closest("[data-reveal-group]") === group);
    const profile = group.dataset.revealProfile as RevealProfile | undefined;
    const timing = REVEAL_TIMINGS[profile ?? "sequence"] ?? REVEAL_TIMINGS.sequence;
    const settings = isCompactViewport ? timing.compact : timing.desktop;

    items.forEach((item, index) => {
      const details = gsap.utils.toArray<HTMLElement>("[data-reveal-detail]", item);
      const revealFrom = getRevealOrigin(item, index, isCompactViewport);
      if (item.getBoundingClientRect().bottom <= 0) {
        gsap.set(item, item.dataset.revealFrom === "fade" ? { autoAlpha: 1 } : { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0 });
        if (details.length) gsap.set(details, { autoAlpha: 1, y: 0 });
        return;
      }
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: item,
          start: item.dataset.revealStart ?? settings.start,
          toggleActions: REPLAY_ACTIONS,
        },
      });

      timeline.fromTo(
        item,
        revealFrom,
        item.dataset.revealFrom === "fade"
          ? { autoAlpha: 1, duration: settings.itemDuration }
          : { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: settings.itemDuration },
      );

      const movingDetails = details.filter((detail) => detail.dataset.revealDetail !== "fade");
      const fadingDetails = details.filter((detail) => detail.dataset.revealDetail === "fade");

      if (movingDetails.length) {
        timeline.fromTo(
          movingDetails,
          { autoAlpha: 0, y: isCompactViewport ? 8 : 11 },
          { autoAlpha: 1, y: 0, duration: settings.detailDuration, stagger: settings.detailStagger, ease: "power2.out" },
          `-=${settings.detailOverlap}`,
        );
      }

      if (fadingDetails.length) {
        timeline.fromTo(
          fadingDetails,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: settings.detailDuration, stagger: settings.detailStagger, ease: "power2.out" },
          `-=${settings.detailOverlap}`,
        );
      }
    });
  });
}

function createWideParallax(root: HTMLElement) {
  const homeHero = root.querySelector<HTMLElement>("[data-hero-section]");
  const homeArt = homeHero?.querySelector<HTMLElement>("[data-hero-art]");
  if (homeHero && homeArt && !homeArt.hasAttribute("data-destination-parallax")) {
    gsap.to(homeArt, {
      yPercent: -5,
      ease: "none",
      scrollTrigger: {
        trigger: homeHero,
        start: "top top",
        end: "bottom top",
        scrub: 0.7,
        invalidateOnRefresh: true,
      },
    });
  }

  gsap.utils.toArray<HTMLElement>("[data-destination-parallax]", root).forEach((art) => {
    const section = art.closest<HTMLElement>("[data-destination-section]");
    if (!section) return;

    gsap.to(art, {
      yPercent: -6,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
  });

  const closing = root.querySelector<HTMLElement>("[data-closing-section]");
  const closingOrbit = root.querySelector<HTMLElement>("[data-closing-orbit]");
  if (closing && closingOrbit) {
    gsap.to(closingOrbit, {
      yPercent: -10,
      scale: 1.08,
      ease: "none",
      scrollTrigger: {
        trigger: closing,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.9,
        invalidateOnRefresh: true,
      },
    });
  }
}

export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing-root]");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const isCompactViewport = window.matchMedia(COMPACT_VIEWPORT).matches;
    const responsiveMotion = gsap.matchMedia(root);

    const context = gsap.context(() => {
      const hero = root.querySelector<HTMLElement>("[data-hero-section]");
      if (hero) {
        const heroArt = hero.querySelector<HTMLElement>("[data-hero-art]");
        const heroTimeline = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: hero,
            start: "top 88%",
            end: "bottom top",
            toggleActions: REPLAY_ACTIONS,
          },
        });

        const brandDetails = gsap.utils.toArray<HTMLElement>("[data-hero-brand-detail]", root);
        const movingBrandDetails = brandDetails.filter((item) => item.dataset.heroBrandDetail !== "fade");
        const fadingBrandDetails = brandDetails.filter((item) => item.dataset.heroBrandDetail === "fade");

        heroTimeline
          .fromTo(
            "[data-hero-brand]",
            { opacity: 0 },
            { opacity: 1, duration: isCompactViewport ? 0.38 : 0.48 },
            0,
          )
          .fromTo(
            "[data-hero-kicker]",
            { opacity: 0, y: isCompactViewport ? 10 : 14 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.38 : 0.48 },
            0.06,
          )
          .fromTo(
            "[data-hero-line] > span",
            { opacity: 0, yPercent: 108 },
            { opacity: 1, yPercent: 0, stagger: isCompactViewport ? 0.075 : 0.11, duration: isCompactViewport ? 0.56 : 0.7 },
            0.18,
          )
          .fromTo(
            "[data-hero-description]",
            { opacity: 0, y: isCompactViewport ? 10 : 14 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.36 : 0.45 },
            0.43,
          )
          .fromTo(
            "[data-hero-actions] > *",
            { opacity: 0 },
            { opacity: 1, duration: isCompactViewport ? 0.32 : 0.42, stagger: isCompactViewport ? 0.055 : 0.08 },
            isCompactViewport ? 0.46 : 0.5,
          );

        if (movingBrandDetails.length) {
          heroTimeline.fromTo(
            movingBrandDetails,
            { opacity: 0, y: isCompactViewport ? -5 : -7 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.28 : 0.38, stagger: isCompactViewport ? 0.028 : 0.045 },
            0.08,
          );
        }

        if (fadingBrandDetails.length) {
          heroTimeline.fromTo(
            fadingBrandDetails,
            { opacity: 0 },
            { opacity: 1, duration: isCompactViewport ? 0.28 : 0.38, stagger: isCompactViewport ? 0.028 : 0.045 },
            0.08,
          );
        }

        const actionDetails = gsap.utils.toArray<HTMLElement>("[data-hero-action-detail]", hero);
        if (actionDetails.length) {
          heroTimeline.fromTo(
            actionDetails,
            { opacity: 0, y: isCompactViewport ? 6 : 8 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.26 : 0.32, stagger: isCompactViewport ? 0.025 : 0.04, ease: "power2.out" },
            isCompactViewport ? 0.58 : 0.62,
          );
        }

        const accountDetails = gsap.utils.toArray<HTMLElement>("[data-hero-account-detail]", hero);
        if (accountDetails.length) {
          heroTimeline.fromTo(
            accountDetails,
            { opacity: 0, y: isCompactViewport ? 5 : 7 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.24 : 0.3, stagger: isCompactViewport ? 0.025 : 0.035, ease: "power2.out" },
            0.76,
          );
        }

        if (heroArt) {
          const artOrbits = gsap.utils.toArray<HTMLElement>("[data-hero-art-orbit]", heroArt);
          const artDetails = gsap.utils.toArray<HTMLElement>("[data-hero-art-detail]", heroArt);

          heroTimeline.fromTo(
            heroArt,
            { opacity: 0, y: isCompactViewport ? 16 : 22, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: isCompactViewport ? 0.58 : 0.72 },
            0.4,
          );

          if (artOrbits.length) {
            heroTimeline.fromTo(
              artOrbits,
              { opacity: 0 },
              { opacity: 1, duration: isCompactViewport ? 0.5 : 0.64, stagger: isCompactViewport ? 0.04 : 0.06, ease: "power2.out" },
              0.58,
            );
          }

          if (artDetails.length) {
            heroTimeline.fromTo(
              artDetails,
              { opacity: 0, y: isCompactViewport ? 10 : 14, scale: 0.97 },
              { opacity: 1, y: 0, scale: 1, duration: isCompactViewport ? 0.34 : 0.46, stagger: isCompactViewport ? 0.024 : 0.035, ease: "power2.out" },
              0.68,
            );
          }
        }

        heroTimeline.fromTo(
          "[data-hero-sequence-item]",
          { opacity: 0 },
          { opacity: 1, duration: isCompactViewport ? 0.3 : 0.36, stagger: isCompactViewport ? 0.045 : 0.065 },
          0.72,
        );

        const sequenceDetails = gsap.utils.toArray<HTMLElement>("[data-hero-sequence-detail]", hero);
        if (sequenceDetails.length) {
          heroTimeline.fromTo(
            sequenceDetails,
            { opacity: 0, y: isCompactViewport ? 6 : 8 },
            { opacity: 1, y: 0, duration: isCompactViewport ? 0.24 : 0.3, stagger: isCompactViewport ? 0.025 : 0.035, ease: "power2.out" },
            0.8,
          );
        }
      }
    }, root);

    responsiveMotion.add(
      { all: "all", compact: COMPACT_VIEWPORT, wide: "(min-width: 900px)" },
      ({ conditions }) => {
        createSectionReveals(root, Boolean(conditions?.compact));
        if (conditions?.wide) createWideParallax(root);
      },
    );

    let disposed = false;
    let refreshFrame = 0;
    const scheduleRefresh = () => {
      if (disposed || refreshFrame) return;
      refreshFrame = window.requestAnimationFrame(() => {
        refreshFrame = 0;
        if (!disposed) ScrollTrigger.refresh();
      });
    };
    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(scheduleRefresh)
      : null;

    resizeObserver?.observe(root);
    window.addEventListener("resize", scheduleRefresh, { passive: true });
    window.addEventListener("orientationchange", scheduleRefresh);
    window.addEventListener("load", scheduleRefresh, { once: true });
    window.visualViewport?.addEventListener("resize", scheduleRefresh, { passive: true });
    void document.fonts?.ready.then(scheduleRefresh);
    scheduleRefresh();

    return () => {
      disposed = true;
      responsiveMotion.revert();
      context.revert();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleRefresh);
      window.removeEventListener("orientationchange", scheduleRefresh);
      window.removeEventListener("load", scheduleRefresh);
      window.visualViewport?.removeEventListener("resize", scheduleRefresh);
      if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
    };
  }, []);

  return null;
}
