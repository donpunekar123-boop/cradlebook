"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { spring } from "@/lib/motion";

import { Segmented } from "./shared";
import { TABS, type Tab } from "./types";


/** Switches instantly on the client and keeps ?tab= in the address for reloads and shortcuts. */
export function FeedingTabs({ initial, panels }: { initial: Tab; panels: Record<Tab, ReactNode> }) {
  const [tab, setTab] = useState<Tab>(initial);
  const choose = (t: Tab) => {
    setTab(t);
    const url = new URL(window.location.href);
    if (t === "milk") url.searchParams.delete("tab");
    else url.searchParams.set("tab", t);
    window.history.replaceState(window.history.state, "", url);
  };
  return (
    <>
      <div className="sticky top-0 z-20 -mx-5 mb-8 bg-background/85 px-5 py-2 backdrop-blur-md sm:mx-0 sm:px-0 lg:static lg:bg-transparent lg:backdrop-blur-none">
        <Segmented label="Section" value={tab} onChange={choose} options={TABS} size="lg" />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          aria-label={TABS.find((t) => t.value === tab)!.label}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={spring.snappy}
        >
          {panels[tab]}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
