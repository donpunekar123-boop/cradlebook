"use client";

import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";

import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const W = 120;
const BODY = { x: 20, y: 62, w: 80, h: 150, r: 24 };

/**
 * A frosted-glass baby bottle (pure SVG: radial shading, specular strip, soft
 * shadow) whose milk rises toward `fill` (0–1) with a gentle sine ripple.
 * It gives a small spring bounce whenever `bump` changes (a new feed).
 */
export function MilkBottle({ fill, bump, label, className }: { fill: number; bump?: number | string; label: string; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate();
  const first = useRef(true);
  const level = Math.max(0, Math.min(1, fill));
  const top = BODY.y + 8 + (BODY.h - 12) * (1 - level);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce || !scope.current) return;
    void animate(scope.current, { scale: [1, 1.06, 0.98, 1], rotate: [0, -2, 1, 0] }, { duration: 0.6, ease: "easeOut" });
  }, [bump, reduce, animate, scope]);

  // Two wavelengths wide so the ripple can slide by one and loop seamlessly.
  const wave = (amp: number) => {
    const len = BODY.w;
    let d = `M${BODY.x - len} 0`;
    for (let x = 0; x <= len * 3; x += 4) d += ` L${BODY.x - len + x} ${(amp * Math.sin((x / len) * Math.PI * 2)).toFixed(2)}`;
    return `${d} L${BODY.x + 2 * len} 400 L${BODY.x - len} 400 Z`;
  };

  return (
    <div ref={scope} className={cn("origin-bottom", className)} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${W} 222`} className="h-full w-full overflow-visible">
        <defs>
          <clipPath id={`${uid}-body`}>
            <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.r} />
          </clipPath>
          <radialGradient id={`${uid}-glass`} cx="30%" cy="35%" r="85%">
            <stop offset="0%" stopColor="var(--glass)" />
            <stop offset="100%" stopColor="var(--lavender)" stopOpacity="0.22" />
          </radialGradient>
          <linearGradient id={`${uid}-milk`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--milk)" />
            <stop offset="55%" stopColor="var(--milk)" />
            <stop offset="100%" stopColor="var(--milk-shade)" />
          </linearGradient>
          <radialGradient id={`${uid}-teat`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="var(--lavender-soft)" />
            <stop offset="100%" stopColor="var(--lavender)" />
          </radialGradient>
          <filter id={`${uid}-shadow`} x="-30%" y="-20%" width="160%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="var(--foreground)" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Teat and collar */}
        <path d="M44 62 C44 40 50 16 60 10 C70 16 76 40 76 62 Z" fill={`url(#${uid}-teat)`} />
        <ellipse cx="55" cy="22" rx="3" ry="6" fill="white" opacity="0.45" />
        <rect x="30" y="46" width="60" height="20" rx="7" fill="var(--lavender)" />
        <rect x="30" y="46" width="60" height="6" rx="3" fill="white" opacity="0.3" />

        {/* Glass */}
        <g filter={`url(#${uid}-shadow)`}>
          <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.r} fill={`url(#${uid}-glass)`} />
        </g>

        {/* Milk */}
        <g clipPath={`url(#${uid}-body)`}>
          <motion.g initial={false} animate={{ y: top }} transition={reduce ? { duration: 0 } : spring.calm}>
            <motion.path
              d={wave(3)}
              fill={`url(#${uid}-milk)`}
              opacity="0.7"
              animate={reduce ? undefined : { x: [0, -BODY.w] }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
            <motion.path
              d={wave(2.2)}
              transform="translate(0 2)"
              fill={`url(#${uid}-milk)`}
              animate={reduce ? undefined : { x: [-BODY.w, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
            />
          </motion.g>
        </g>

        {/* Measurement ticks */}
        {[0.25, 0.5, 0.75].map((f) => {
          const y = BODY.y + 8 + (BODY.h - 12) * (1 - f);
          return (
            <line
              key={f}
              x1={BODY.x + BODY.w - 18}
              x2={BODY.x + BODY.w - 8}
              y1={y}
              y2={y}
              stroke="var(--muted-foreground)"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Specular strip and rim */}
        <rect x={BODY.x + 9} y={BODY.y + 14} width="7" height={BODY.h - 40} rx="3.5" fill="white" opacity="0.4" />
        <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.r} fill="none" stroke="var(--border)" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

/** AAP: most babies take no more than about 960 ml (32 oz) of formula a day. */
export const DAILY_CEILING_ML = 960;

/**
 * What a "full" bottle means today: her average bottle volume on earlier days
 * we have, or the AAP daily ceiling when there is no history yet.
 */
export function bottleGoal(feeds: { at: string; amountMl: number | null }[], today: string, dayOf: (iso: string) => string) {
  const byDay = new Map<string, number>();
  for (const f of feeds) {
    if (!f.amountMl) continue;
    const d = dayOf(f.at);
    if (d === today) continue;
    byDay.set(d, (byDay.get(d) ?? 0) + f.amountMl);
  }
  if (!byDay.size) return DAILY_CEILING_ML;
  const avg = [...byDay.values()].reduce((s, v) => s + v, 0) / byDay.size;
  return Math.max(120, Math.min(DAILY_CEILING_ML, avg));
}
