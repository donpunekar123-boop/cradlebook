"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * The hero photo drifts a little slower than the page and dissolves as it
 * scrolls away, so it sinks behind her age instead of sliding off as a block.
 * Transform and opacity only; still when reduced motion is on.
 */
export function PortraitImage({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const opacity = useTransform(scrollYProgress, [0, 0.9], [1, 0]);

  return (
    <div ref={ref} className="absolute inset-0">
      <motion.img
        src={src}
        alt={alt}
        style={reduce ? undefined : { y, scale, opacity }}
        className="size-full object-cover will-change-transform"
      />
    </div>
  );
}
