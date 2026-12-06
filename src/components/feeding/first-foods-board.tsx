"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { Asset3D } from "@/components/visual/asset-3d";
import { FOOD_BOARD, tileFor } from "@/data/food-board";
import type { AssetSlug } from "@/data/assets-3d";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useNow } from "./shared";

type Taste = { foodName: string; at: string };

const short = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

/**
 * A board of 3D food stamps. Untried foods wait in soft grey; a first taste
 * presses its stamp into colour, with the day it happened underneath.
 */
export function FirstFoodsBoard({ firsts }: { firsts: Taste[] }) {
  const reduce = useReducedMotion();
  const now = useNow(); // dates are local; render them after mount
  const stamped = new Map<AssetSlug, Taste>();
  const extra: string[] = [];
  for (const t of [...firsts].sort((a, b) => a.at.localeCompare(b.at))) {
    const slug = tileFor(t.foodName);
    if (!slug) extra.push(t.foodName);
    else if (!stamped.has(slug)) stamped.set(slug, t);
  }
  // Stamps already there on first render stay still; new ones press in.
  const [seen] = useState(() => new Set(stamped.keys()));

  return (
    <div className="grid gap-4">
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6 lg:grid-cols-8">
        {FOOD_BOARD.map((tile) => {
          const taste = stamped.get(tile.slug);
          const fresh = taste && !seen.has(tile.slug) && !reduce;
          return (
            <li key={tile.slug} className="flex flex-col items-center gap-1 text-center">
              <div className={cn("relative grid size-14 place-items-center rounded-2xl", taste ? "bg-lavender-soft/60" : "bg-surface-sunken")}>
                {taste && <span aria-hidden className="absolute inset-0 rounded-2xl ring-1 ring-gold/40 ring-inset" />}
                <motion.div
                  initial={fresh ? { scale: 1.8, rotate: -14, opacity: 0 } : false}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={spring.snappy}
                >
                  <Asset3D
                    name={tile.slug}
                    size={40}
                    alt={taste ? `${tile.label}, tried` : `${tile.label}, not yet`}
                    className={cn("transition-[filter,opacity] duration-500", taste ? "drop-shadow-sm" : "opacity-40 grayscale")}
                  />
                </motion.div>
              </div>
              <span className={cn("text-[0.6875rem] leading-tight", taste ? "text-foreground" : "text-muted-foreground")}>{tile.label}</span>
              <span className="h-3 text-[0.625rem] leading-none text-muted-foreground tabular-nums">
                {taste && now ? short.format(new Date(taste.at)) : ""}
              </span>
            </li>
          );
        })}
      </ul>
      {extra.length > 0 && (
        <p className="border-t border-hairline pt-3 text-sm">
          <span className="text-label text-muted-foreground">Also tried </span>
          {extra.join(", ")}
        </p>
      )}
    </div>
  );
}
