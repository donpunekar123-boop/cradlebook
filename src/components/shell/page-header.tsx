import { BellButton } from "@/components/notifications/notification-center";
import { cn } from "@/lib/utils";

import { AddButton } from "./quick-add";

/**
 * A screen's large title. On phones a slim bar above it carries the bell and the Add button,
 * as iOS does, so nothing floats over the page.
 */
export function PageHeader({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <>
      <div className="flex h-12 items-center justify-end gap-2 lg:hidden print:hidden">
        <BellButton />
        <AddButton />
      </div>
      <header className={cn("flex min-h-14 items-end justify-between gap-4 pb-8 lg:pt-0", className)}>
        <h1 className="text-headline sm:text-display">{title}</h1>
        {children}
      </header>
    </>
  );
}
