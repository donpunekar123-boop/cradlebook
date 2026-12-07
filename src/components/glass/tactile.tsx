"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { forwardRef } from "react";

import { spring } from "@/lib/motion";

/**
 * A button with native iOS press physics: it squeezes to 96% under the finger and
 * springs back. On a mouse it also lifts 1px on hover (Motion ignores hover from
 * touch). Reduced motion is honoured by the app-wide MotionConfig.
 */
export const TactileButton = forwardRef<HTMLButtonElement, HTMLMotionProps<"button">>(function TactileButton(
  { type = "button", ...props },
  ref,
) {
  return <motion.button ref={ref} type={type} whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} transition={spring.press} {...props} />;
});

/** The same press physics to spread onto any motion element (cards, tiles). */
export const tactile = { whileHover: { y: -1 }, whileTap: { scale: 0.96 }, transition: spring.press } as const;
