"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const kinds: Record<string, Keyframe[]> = {
  up: [{ opacity: 0, translate: "0 32px" }, { opacity: 1, translate: "0 0" }],
  image: [{ clipPath: "inset(100% 0 0 0 round 24px)" }, { clipPath: "inset(0 0 0 0 round 24px)" }],
  line: [{ scale: "0 1" }, { scale: "1 1" }],
};
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Fait apparaître au défilement les éléments marqués data-reveal ("up", "image" ou "line").
 * Seuls ceux qui sont sous l'écran attendent : sans JavaScript, ou si les animations sont
 * réduites sur l'appareil, tout est visible dès le départ.
 */
export function Motion() {
  const path = usePathname();
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!calm()) document.getElementById("main")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: "ease-out" });
  }, [path]);

  useEffect(() => {
    if (calm()) return;
    const waiting = new Map<Element, Animation>();
    const known = new WeakSet<Element>();
    const seen = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { isIntersecting, target } of entries) {
        const animation = waiting.get(target);
        if (!isIntersecting || !animation) continue;
        seen.unobserve(target);
        waiting.delete(target);
        animation.effect?.updateTiming({ delay: Math.min(order++, 6) * 80 });
        animation.onfinish = () => animation.cancel();
        animation.play();
      }
    }, { rootMargin: "0px 0px -8% 0px" });

    const prepare = (root: ParentNode) => {
      for (const el of root.querySelectorAll<HTMLElement>("[data-reveal]")) {
        if (known.has(el)) continue;
        known.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight) continue;
        const animation = el.animate(kinds[el.dataset.reveal || "up"] ?? kinds.up!, { duration: 900, easing: EASE, fill: "both" });
        animation.pause();
        waiting.set(el, animation);
        seen.observe(el);
      }
    };
    prepare(document);
    const added = new MutationObserver((changes) => {
      if (changes.some((c) => c.addedNodes.length)) prepare(document);
      for (const [el, animation] of waiting) if (!el.isConnected) { animation.cancel(); seen.unobserve(el); waiting.delete(el); }
    });
    added.observe(document.body, { childList: true, subtree: true });
    const showAll = () => { for (const a of waiting.values()) a.cancel(); waiting.clear(); };
    window.addEventListener("beforeprint", showAll);
    return () => { showAll(); seen.disconnect(); added.disconnect(); window.removeEventListener("beforeprint", showAll); };
  }, []);
  return null;
}
