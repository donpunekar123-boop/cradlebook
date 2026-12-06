"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** A timestamp shown in the viewer's own timezone (rendered after hydration). */
export function LocalTime({ iso, className }: { iso: string; className?: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(
        new Date(iso),
      ),
    () => "",
  );
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
