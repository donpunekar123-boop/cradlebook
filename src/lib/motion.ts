import type { Transition } from "motion/react";

/**
 * One motion vocabulary for the whole app. Critically damped springs: they
 * settle without overshoot, so nothing bounces. Interactions are quick,
 * reveals are slow and quiet.
 */
export const spring = {
  /** taps, toggles, small UI state */
  snappy: { type: "spring", stiffness: 520, damping: 44, mass: 0.7 },
  /** layout changes, sheets, dialogs, shared-element photos */
  gentle: { type: "spring", stiffness: 260, damping: 34, mass: 0.9 },
  /** iOS-style press and the sliding glass pill: a quick spring with a little life in it */
  press: { type: "spring", stiffness: 500, damping: 30 },
  /** content arriving on screen */
  calm: { type: "spring", stiffness: 120, damping: 26, mass: 1 },
} satisfies Record<string, Transition>;

/** Hover lift for photos and tappable surfaces: 2px, never a scale jump. */
export const lift = { y: -2 };
