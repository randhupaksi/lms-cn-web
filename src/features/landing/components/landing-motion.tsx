"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const REPLAY_ACTIONS = "play none none reverse";

function getRevealOrigin(item: HTMLElement, index: number) {
  const direction = item.dataset.revealFrom ?? ["up", "left", "right"][index % 3];

  if (direction === "fade") return { opacity: 0 };
  if (direction === "left") return { opacity: 0, x: -28, y: 8, rotation: -1.2 };
  if (direction === "right") return { opacity: 0, x: 28, y: 8, rotation: 1.2 };
  if (direction === "scale") return { opacity: 0, y: 14, scale: 0.94 };
  return { opacity: 0, y: 22, scale: 0.985 };
}

export function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-landing-root]");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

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
            invalidateOnRefresh: true,
          },
        });

        const brandDetails = gsap.utils.toArray<HTMLElement>("[data-hero-brand-detail]", root);
        const movingBrandDetails = brandDetails.filter((item) => item.dataset.heroBrandDetail !== "fade");
        const fadingBrandDetails = brandDetails.filter((item) => item.dataset.heroBrandDetail === "fade");

        heroTimeline
          .fromTo(
            "[data-hero-brand]",
            { opacity: 0 },
            { opacity: 1, duration: 0.48 },
            0,
          )
          .fromTo(
            "[data-hero-kicker]",
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.48 },
            0.06,
          )
          .fromTo(
            "[data-hero-line] > span",
            { opacity: 0, yPercent: 108 },
            { opacity: 1, yPercent: 0, stagger: 0.11, duration: 0.7 },
            0.18,
          )
          .fromTo(
            "[data-hero-description]",
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.45 },
            0.43,
          )
          .fromTo(
            "[data-hero-actions] > *",
            { opacity: 0 },
            { opacity: 1, duration: 0.42, stagger: 0.08 },
            0.54,
          );

        if (movingBrandDetails.length) {
          heroTimeline.fromTo(
            movingBrandDetails,
            { opacity: 0, y: -7 },
            { opacity: 1, y: 0, duration: 0.38, stagger: 0.045 },
            0.08,
          );
        }

        if (fadingBrandDetails.length) {
          heroTimeline.fromTo(
            fadingBrandDetails,
            { opacity: 0 },
            { opacity: 1, duration: 0.38, stagger: 0.045 },
            0.08,
          );
        }

        const actionDetails = gsap.utils.toArray<HTMLElement>("[data-hero-action-detail]", hero);
        if (actionDetails.length) {
          heroTimeline.fromTo(
            actionDetails,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.32, stagger: 0.04, ease: "power2.out" },
            0.68,
          );
        }

        const accountDetails = gsap.utils.toArray<HTMLElement>("[data-hero-account-detail]", hero);
        if (accountDetails.length) {
          heroTimeline.fromTo(
            accountDetails,
            { opacity: 0, y: 7 },
            { opacity: 1, y: 0, duration: 0.3, stagger: 0.035, ease: "power2.out" },
            0.76,
          );
        }

        if (heroArt) {
          const artOrbits = gsap.utils.toArray<HTMLElement>("[data-hero-art-orbit]", heroArt);
          const artDetails = gsap.utils.toArray<HTMLElement>("[data-hero-art-detail]", heroArt);

          heroTimeline.fromTo(
            heroArt,
            { opacity: 0, y: 22, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: 0.72 },
            0.4,
          );

          if (artOrbits.length) {
            heroTimeline.fromTo(
              artOrbits,
              { opacity: 0 },
              { opacity: 1, duration: 0.64, stagger: 0.06, ease: "power2.out" },
              0.58,
            );
          }

          if (artDetails.length) {
            heroTimeline.fromTo(
              artDetails,
              { opacity: 0, y: 14, scale: 0.97 },
              { opacity: 1, y: 0, scale: 1, duration: 0.46, stagger: 0.035, ease: "power2.out" },
              0.68,
            );
          }
        }

        heroTimeline.fromTo(
          "[data-hero-sequence-item]",
          { opacity: 0 },
          { opacity: 1, duration: 0.36, stagger: 0.065 },
          0.72,
        );

        const sequenceDetails = gsap.utils.toArray<HTMLElement>("[data-hero-sequence-detail]", hero);
        if (sequenceDetails.length) {
          heroTimeline.fromTo(
            sequenceDetails,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.3, stagger: 0.035, ease: "power2.out" },
            0.8,
          );
        }
      }

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]", root).forEach((group) => {
        const items = gsap
          .utils.toArray<HTMLElement>("[data-reveal-item]", group)
          .filter((item) => item.closest("[data-reveal-group]") === group);

        items.forEach((item, index) => {
          const details = gsap.utils.toArray<HTMLElement>("[data-reveal-detail]", item);
          const timeline = gsap.timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: {
              trigger: item,
              start: item.dataset.revealStart ?? "top 92%",
              end: item.dataset.revealEnd ?? "top 68%",
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          });

          timeline.fromTo(
            item,
            getRevealOrigin(item, index),
            item.dataset.revealFrom === "fade"
              ? { opacity: 1, duration: 0.5 }
              : { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 0.5 },
          );

          const movingDetails = details.filter((detail) => detail.dataset.revealDetail !== "fade");
          const fadingDetails = details.filter((detail) => detail.dataset.revealDetail === "fade");

          if (movingDetails.length) {
            timeline.fromTo(
              movingDetails,
              { opacity: 0, y: 11 },
              { opacity: 1, y: 0, duration: 0.34, stagger: 0.045, ease: "power2.out" },
              "-=0.2",
            );
          }

          if (fadingDetails.length) {
            timeline.fromTo(
              fadingDetails,
              { opacity: 0 },
              { opacity: 1, duration: 0.34, stagger: 0.045, ease: "power2.out" },
              "-=0.2",
            );
          }
        });
      });

      const prefersWideMotion = window.matchMedia("(min-width: 900px)").matches;
      if (prefersWideMotion) {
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
    }, root);

    return () => context.revert();
  }, []);

  return null;
}
