"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { haptic } from "@/lib/haptics";
import { DAILY, isActive } from "./nav-items";

const ORDER = DAILY.map((d) => d.href);

/** Things a sideways drag already means something on. */
const OWN_GESTURE =
  'input,textarea,select,[contenteditable="true"],[role="slider"],[role="dialog"],[data-vaul-drawer],[data-no-swipe],.recharts-wrapper,nav';

function ownsSideways(target: EventTarget | null) {
  let el = target instanceof Element ? target : null;
  if (!el || el.closest(OWN_GESTURE)) return true;
  // Any horizontal scroller on the way up (filter rows, carousels) keeps its swipe.
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
}

/**
 * Phones: swipe left or right anywhere on Home, Feeding, Play or Photos to move
 * to the neighbouring tab, in dock order. The page leans a little with the
 * finger so the gesture feels held; vertical scrolling, the screen edges (the
 * system back gesture), sheets and anything that scrolls sideways are left alone.
 */
export function SwipeNav() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const at = ORDER.findIndex((h) => isActive(pathname, h));
    if (at < 0) return;
    ORDER.forEach((h, i) => Math.abs(i - at) === 1 && router.prefetch(h));

    const phone = matchMedia("(pointer: coarse) and (width < 64rem)");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const main = document.querySelector("main");
    let start: { x: number; y: number; t: number } | null = null;
    let axis: "x" | "y" | null = null;

    const lean = (px: number | null) => {
      if (!main || still.matches) return;
      main.style.transition = px === null ? "transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)" : "none";
      main.style.transform = px === null ? "" : `translate3d(${px}px, 0, 0)`;
      main.style.willChange = px === null ? "" : "transform";
    };
    // On a committed swipe the page carries on in the swipe's direction and fades,
    // instead of springing back first and then being replaced (which read as a wobble).
    // The route change resets it (cleanup below); the timer covers a navigation that never lands.
    let leaving = 0;
    const leave = (dir: number) => {
      if (!main || still.matches) return;
      main.style.transition = "transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms ease";
      main.style.transform = `translate3d(${dir * 56}px, 0, 0)`;
      main.style.opacity = "0.35";
      leaving = window.setTimeout(() => reset(), 1500);
    };
    const reset = () => {
      if (!main) return;
      main.style.transition = "";
      main.style.transform = "";
      main.style.opacity = "";
      main.style.willChange = "";
    };

    const onStart = (e: TouchEvent) => {
      start = null;
      if (!phone.matches || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX < 24 || t.clientX > innerWidth - 24) return;
      if (ownsSideways(e.target) || document.querySelector('[role="dialog"]')) return;
      start = { x: t.clientX, y: t.clientY, t: performance.now() };
      axis = null;
    };

    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const t = e.touches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (!axis) {
        if (Math.hypot(dx, dy) < 10) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.6 ? "x" : "y";
        if (axis === "y") return void (start = null);
      }
      const next = at + (dx < 0 ? 1 : -1);
      const room = next >= 0 && next < ORDER.length;
      lean(Math.max(-40, Math.min(40, dx * (room ? 0.22 : 0.06))));
    };

    const onEnd = (e: TouchEvent) => {
      if (!start || axis !== "x") return void (start = null);
      const dx = e.changedTouches[0].clientX - start.x;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - start.t);
      start = null;
      const next = at + (dx < 0 ? 1 : -1);
      if ((Math.abs(dx) < 80 && !(speed > 0.45 && Math.abs(dx) > 40)) || next < 0 || next >= ORDER.length) {
        return lean(null);
      }
      haptic("selection");
      leave(dx < 0 ? -1 : 1);
      router.push(ORDER[next]);
    };

    const onCancel = () => {
      start = null;
      lean(null);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
      window.clearTimeout(leaving);
      reset();
    };
  }, [pathname, router]);

  return null;
}
