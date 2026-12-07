"use client";

import { motion } from "motion/react";

/**
 * Page-to-page transition: a quick fade from half strength, so the new page is
 * readable at once instead of starting blank. Content never slides in from offscreen.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} transition={{ duration: 0.12, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
