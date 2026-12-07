"use client";

import { BriefcaseMedical, Plus, Settings2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/name-meaning";
import { BellButton } from "@/components/notifications/notification-center";
import { NightMoon } from "@/components/visual/moonlight-starfield";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { SIDEBAR_GROUPS, isActive } from "./nav-items";
import { useQuickAdd } from "./quick-add";

const item =
  "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 hover:text-foreground";

/** Desktop navigation: a quiet column, no filled blobs. */
export function Sidebar() {
  const pathname = usePathname();
  const { open } = useQuickAdd();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-hairline px-4 py-6 lg:flex print:hidden">
      <div className="flex items-center justify-between gap-2">
        <Link href="/" className="px-3">
          <span className="flex items-center gap-2">
            <Wordmark className="text-2xl" />
            <NightMoon />
          </span>
        </Link>
        <BellButton />
      </div>

      <button
        type="button"
        onClick={() => open()}
        className="mt-8 flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium shadow-xs transition-shadow duration-150 hover:shadow-sm"
      >
        <Plus className="size-4" strokeWidth={1.5} />
        Add
      </button>

      <nav aria-label="Main" className="mt-6 grid gap-3">
        {SIDEBAR_GROUPS.map((group, gi) => (
          <ul key={gi} className={cn("grid gap-0.5", gi > 0 && "border-t border-hairline pt-3")}>
            {group.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(item, active ? "text-foreground" : "text-muted-foreground")}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-indicator"
                        transition={spring.gentle}
                        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-foreground"
                      />
                    )}
                    <Icon className="size-[18px]" strokeWidth={1.5} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </nav>

      <Link
        href="/emergency"
        aria-current={isActive(pathname, "/emergency") ? "page" : undefined}
        className={cn(item, "mt-auto", isActive(pathname, "/emergency") ? "text-foreground" : "text-muted-foreground")}
      >
        <BriefcaseMedical className="size-[18px]" strokeWidth={1.5} />
        Emergency card
      </Link>
      <Link
        href="/settings"
        aria-current={isActive(pathname, "/settings") ? "page" : undefined}
        className={cn(item, isActive(pathname, "/settings") ? "text-foreground" : "text-muted-foreground")}
      >
        <Settings2 className="size-[18px]" strokeWidth={1.5} />
        Settings
      </Link>
    </aside>
  );
}
