"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1024px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True on the desktop layout (lg and up), where sheets slide in from the side. */
export const useIsWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
