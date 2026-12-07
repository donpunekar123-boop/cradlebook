"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";

import { LiquidGlassRoot } from "@/components/glass/glass-surface";

// Smooth scrolling is for a mouse wheel or trackpad. Phones keep their own native
// scrolling, which Lenis would only get in the way of.
const FINE = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useFinePointer = () => useSyncExternalStore(subscribe, () => window.matchMedia(FINE).matches, () => false);

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  return (
    <MotionConfig reducedMotion="user">
      <LiquidGlassRoot>
        {reduce || !fine ? (
          children
        ) : (
          <ReactLenis
            root
            options={{
              lerp: 0.1,
              duration: 1.1,
              smoothWheel: true,
              // No autoToggle: without its transition CSS, stop() leaves an inline
              // `overflow: clip` on <html> that start() never removes, which froze
              // the page after a drawer closed.
              prevent: (node) => Boolean(node.closest?.("[data-vaul-drawer], [role='dialog'], [data-lenis-prevent]")),
            }}
          >
            {children}
          </ReactLenis>
        )}
      </LiquidGlassRoot>
    </MotionConfig>
  );
}
