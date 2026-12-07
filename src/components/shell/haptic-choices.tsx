"use client";

import { useEffect } from "react";

import { haptic } from "@/lib/haptics";

const CHOICE = '[role="radio"],[role="tab"],[role="switch"],[role="checkbox"],[role="option"]';

/**
 * One listener for every choice control in the app: picking a segment, a chip,
 * a tab or flipping a switch gives a faint tick. Re-picking the current option
 * stays silent.
 */
export function HapticChoices() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.(CHOICE);
      if (!el || el.matches(":disabled,[aria-disabled=true]") || el.closest("[data-haptic-off]")) return;
      const role = el.getAttribute("role");
      const on = el.getAttribute(role === "tab" ? "aria-selected" : "aria-checked") === "true";
      if (on && (role === "radio" || role === "tab")) return;
      haptic("selection");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
