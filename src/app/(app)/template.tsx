"use client";

import { motion } from "motion/react";

/** Page-to-page transition: a short cross-fade. Content never slides in from offscreen. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
