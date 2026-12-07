"use client";

import { ChevronRight, Ellipsis, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";

import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { GlassSurface } from "@/components/glass/glass-surface";
import { haptic } from "@/lib/haptics";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { APP, DAILY, EMERGENCY, KEEPSAKES, RECORDS, isActive, moreItemFor, type NavItem } from "./nav-items";

const tab =
  "group/tab relative isolate flex h-14 w-full flex-col items-center justify-center gap-1 rounded-full text-[0.625rem] leading-none font-medium tracking-tight transition-colors duration-150";

// The current tab reads three ways: a lavender pill, lavender ink and a heavier label.
const ON = "font-semibold text-link";
const OFF = "text-muted-foreground";

function Tab({ active, icon: Icon, label, sliding }: { active: boolean; icon: LucideIcon; label: ReactNode; sliding?: boolean }) {
  return (
    <>
      {active && (
        <motion.span
          layoutId="bottom-nav-pill"
          transition={spring.press}
          className="absolute inset-0 -z-10 rounded-full bg-lavender-soft"
        />
      )}
      {/* The squeeze is CSS: motion's whileTap would make this span a second tab stop. */}
      <span className={cn("press flex max-w-full flex-col items-center gap-1 px-1", !sliding && "group-active/tab:scale-[0.88]")}>
        <Icon className="size-5" strokeWidth={1.5} />
        <span className="max-w-full truncate pb-px leading-[1.2]">{label}</span>
      </span>
    </>
  );
}

const SLOTS = DAILY.length + 1; // the daily tabs, then More

/**
 * Slide a finger along the dock to move between tabs: the pill follows the
 * finger and lifting it goes there (More opens its sheet). A tap still works as
 * before; vertical drags are left to the page.
 */
function useScrub(onPick: (index: number) => void) {
  const [scrub, setScrub] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swallowClick = useRef(false);

  const indexAt = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(SLOTS - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * SLOTS)));
  };

  return {
    scrub,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        // A slide's lift does not always produce a click, so never carry the flag over.
        swallowClick.current = false;
        if (e.pointerType === "mouse") return;
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const s = start.current;
        if (!s || s.id !== e.pointerId) return;
        if (scrub === null) {
          const dx = Math.abs(e.clientX - s.x);
          if (dx < 10 || dx < Math.abs(e.clientY - s.y)) return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const i = indexAt(e);
        if (i !== scrub) {
          if (scrub !== null) haptic("selection");
          setScrub(i);
        }
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        if (scrub !== null) {
          swallowClick.current = true;
          haptic("selection");
          onPick(indexAt(e));
        }
        start.current = null;
        setScrub(null);
      },
      onPointerCancel() {
        start.current = null;
        setScrub(null);
      },
      // The lift that ends a slide must not also count as a tap on that tab.
      onClickCapture(e: MouseEvent<HTMLElement>) {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  };
}

/**
 * Phone navigation: a detached Liquid Glass dock with the four places used every
 * day, and More for the rest. On a page behind More, that tab takes the page's
 * icon and name, so the dock always says where you are.
 */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = moreItemFor(pathname);
  const { scrub, handlers } = useScrub((i) => {
    if (i < DAILY.length) {
      if (!isActive(pathname, DAILY[i].href)) router.push(DAILY[i].href);
    } else setOpen(true);
  });
  const lit = (i: number, active: boolean) => (scrub === null ? active : scrub === i);

  return (
    <>
      <nav
        aria-label="Main"
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 px-3 lg:hidden print:hidden"
      >
        <GlassSurface liquid className="pointer-events-auto mx-auto max-w-md rounded-full p-1">
          <ul className="relative flex touch-pan-y select-none" {...handlers}>
            {DAILY.map((item, i) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    draggable={false}
                    className={cn(tab, lit(i, active) ? ON : OFF)}
                  >
                    <Tab active={lit(i, active)} icon={item.icon} label={item.label} sliding={scrub !== null} />
                  </Link>
                </li>
              );
            })}
            <li className="flex-1">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={current ? `${current.label}. More places` : "More places"}
                className={cn(tab, lit(DAILY.length, Boolean(current)) ? ON : OFF)}
              >
                <Tab sliding={scrub !== null} active={lit(DAILY.length, Boolean(current))} icon={current?.icon ?? Ellipsis} label={current?.label.replace(" card", "") ?? "More"} />
              </button>
            </li>
          </ul>
        </GlassSurface>
      </nav>

      <AdaptiveSheet open={open} onOpenChange={setOpen}>
        <MoreSheet pathname={pathname} onNavigate={() => setOpen(false)} />
      </AdaptiveSheet>
    </>
  );
}

function Row({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate: () => void }) {
  const active = moreItemFor(pathname)?.href === item.href;
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className="group flex min-h-14 items-center gap-4 py-3"
      >
        <Icon className={cn("size-5 shrink-0", active ? "text-foreground" : "text-muted-foreground")} strokeWidth={1.5} />
        <span className="min-w-0 flex-1">
          <span className={cn("block", active && "font-medium")}>{item.label}</span>
          {item.hint && <span className="block text-label text-muted-foreground">{item.hint}</span>}
        </span>
        <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
      </Link>
    </li>
  );
}

function Group({ title, items, pathname, onNavigate }: { title: string; items: NavItem[]; pathname: string; onNavigate: () => void }) {
  return (
    <section className="mt-5">
      <h3 className="mb-1 text-label font-medium text-muted-foreground">{title}</h3>
      <ul className="divide-y divide-hairline">
        {items.map((i) => (
          <Row key={i.href} item={i} pathname={pathname} onNavigate={onNavigate} />
        ))}
      </ul>
    </section>
  );
}

function MoreSheet({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <div className="px-5 pt-4 pb-6">
      <AdaptiveSheetTitle className="font-serif text-title font-normal">More</AdaptiveSheetTitle>
      <AdaptiveSheetDescription className="sr-only">Records, keepsakes, the emergency card and settings</AdaptiveSheetDescription>
      <Group title="Records" items={RECORDS} pathname={pathname} onNavigate={onNavigate} />
      <Group title="Keep and carry" items={[KEEPSAKES, EMERGENCY]} pathname={pathname} onNavigate={onNavigate} />
      <Group title="App" items={APP} pathname={pathname} onNavigate={onNavigate} />
    </div>
  );
}
