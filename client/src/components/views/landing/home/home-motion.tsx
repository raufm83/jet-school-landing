"use client";

import { useEffect } from "react";

const ROOT = "jet-home-motion";
const SECTIONS =
  "#hero, #about, #reviews, #media, #gallery, #blogs, [data-jet-home-section]";
const CARDS = [
  '[data-jet-home-section="courses"] .grid > a',
  "#about .grid > div",
  "#reviews .grid > div",
  "#media .grid > div",
  "#gallery .grid > div",
  "#blogs .swiper-slide > div",
  "[data-jet-home-card]",
].join(", ");

/** Progressive enhancement only: no content is hidden while JavaScript loads. */
export function HomeMotionObserver() {
  useEffect(() => {
    const root = document.getElementById(ROOT);
    if (!root || !("IntersectionObserver" in window)) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observed = new WeakSet<Element>();
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (!reduce.matches) {
            entry.target.setAttribute("data-jet-home-reveal", "");
          }
          reveal.unobserve(entry.target);
        }
      },
      { threshold: 0.12 },
    );
    const ambient = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute("data-jet-home-offscreen", !entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px" },
    );

    const register = () => {
      root.querySelectorAll(SECTIONS).forEach((section) => {
        if (observed.has(section)) return;
        observed.add(section);
        ambient.observe(section);
      });
      root.querySelectorAll(CARDS).forEach((card) => {
        if (observed.has(card)) return;
        observed.add(card);
        if (!reduce.matches && card.getBoundingClientRect().top > window.innerHeight) {
          reveal.observe(card);
        }
      });
    };
    register();
    // The homepage streams reviews, projects, gallery and blog asynchronously.
    const mutations = new MutationObserver(register);
    mutations.observe(root, { childList: true, subtree: true });

    const updateVisibility = () => {
      root.toggleAttribute("data-jet-home-tab-hidden", document.hidden);
    };
    document.addEventListener("visibilitychange", updateVisibility);
    updateVisibility();
    return () => {
      mutations.disconnect();
      ambient.disconnect();
      reveal.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      root.removeAttribute("data-jet-home-tab-hidden");
      root.querySelectorAll("[data-jet-home-offscreen], [data-jet-home-reveal]").forEach((node) => {
        node.removeAttribute("data-jet-home-offscreen");
        node.removeAttribute("data-jet-home-reveal");
      });
    };
  }, []);
  return null;
}
