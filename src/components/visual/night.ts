"use client";

import { useSyncExternalStore } from "react";

/** 8:00 PM to 5:30 AM on this device's clock. */
export const isNightHour = (d = new Date()) => {
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= 20 * 60 || m < 5 * 60 + 30;
};

function subscribeNight(cb: () => void) {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
}
/** True at night; false during server render. */
export const useNightHour = () => useSyncExternalStore(subscribeNight, () => isNightHour(), () => false);

function subscribeDark(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
/** The resolved theme (next-themes puts .dark on <html>). */
export const useDarkTheme = () =>
  useSyncExternalStore(subscribeDark, () => document.documentElement.classList.contains("dark"), () => false);
