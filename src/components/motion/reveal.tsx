"use client";

import { InView } from "@/components/ui/in-view";
import { spring } from "@/lib/motion";

/**
 * Quiet in-view reveal: 8px rise and fade, once. No blur, no stagger cascades.
 * Use `delay` sparingly, only to separate a focal element from what follows it.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: React.ElementType;
}) {
  return (
    <InView
      as={as}
      once
      className={className}
      viewOptions={{ once: true, margin: "0px 0px -8% 0px" }}
      variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
      transition={{ ...spring.calm, delay }}
    >
      {children}
    </InView>
  );
}
