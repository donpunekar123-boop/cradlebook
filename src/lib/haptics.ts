/**
 * Haptics in the spirit of Android's own system feedback: a crisp, barely-there
 * tick when moving between tabs or picking an option, never a buzz. The web can
 * only set how long the motor runs, so "Light" uses pulses of a few
 * milliseconds, which modern phones render as a tick. Android browsers support
 * it; iPhone browsers ignore it, so it is never the only feedback.
 * The level is chosen in Settings and stored on this device only.
 */
export type Haptic = "selection" | "tap" | "success" | "warning";
export type HapticLevel = "off" | "light" | "medium";

const PATTERNS: Record<Exclude<HapticLevel, "off">, Record<Haptic, number | number[]>> = {
  light: { selection: 2, tap: 3, success: [2, 70, 3], warning: [4, 90, 4] },
  medium: { selection: 6, tap: 9, success: [6, 70, 9], warning: [12, 90, 12] },
};

const KEY = "cradlebook.haptics";
const listeners = new Set<() => void>();
let lastSelection = 0;

export const hapticsSupported = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export function hapticLevel(): HapticLevel {
  try {
    const v = localStorage.getItem(KEY);
    return v === "off" || v === "medium" ? v : "light";
  } catch {
    return "light";
  }
}

export function setHapticLevel(level: HapticLevel) {
  try {
    if (level === "light") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, level);
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribeHaptics(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function haptic(kind: Haptic = "tap") {
  const level = hapticLevel();
  if (level === "off" || !hapticsSupported()) return;
  // A finger sliding across options should tick, not buzz.
  if (kind === "selection") {
    const now = performance.now();
    if (now - lastSelection < 60) return;
    lastSelection = now;
  }
  try {
    navigator.vibrate(PATTERNS[level][kind]);
  } catch {}
}
