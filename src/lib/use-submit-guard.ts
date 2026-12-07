"use client";

import { useCallback, useRef, useTransition } from "react";

/**
 * useTransition for saves: a second call while the first is still running is
 * ignored. `pending` only disables the button after React re-renders, so a
 * quick double tap could otherwise save the same entry twice.
 */
export function useSubmitTransition() {
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  const start = useCallback((fn: () => void | Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    startTransition(async () => {
      try {
        await fn();
      } finally {
        busy.current = false;
      }
    });
  }, []);
  return [pending, start] as const;
}

