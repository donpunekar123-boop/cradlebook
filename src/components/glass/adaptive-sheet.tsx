"use client";

import { useLenis } from "lenis/react";
import { createContext, useContext, useEffect, type ComponentProps, type ReactNode } from "react";
import { Drawer } from "vaul";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsWide } from "@/lib/use-is-wide";
import { cn } from "@/lib/utils";

const Mode = createContext<"drawer" | "sheet">("sheet");

/**
 * A quick-entry sheet that behaves like iOS on a phone: a vaul drawer in frosted
 * glass with a grab handle, dragged down to dismiss with rubber-band resistance.
 * On the desktop layout it is the usual sheet sliding in from the right.
 * Use AdaptiveSheetTitle and AdaptiveSheetDescription inside it.
 */
export function AdaptiveSheet({
  open,
  onOpenChange,
  children,
  className,
  wideClassName,
  tall,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** Classes for the phone drawer's content. */
  className?: string;
  /** Classes for the desktop sheet. */
  wideClassName?: string;
  /** Open nearly full height (long forms). */
  tall?: boolean;
}) {
  const wide = useIsWide();
  const lenis = useLenis();

  // Smooth scrolling pauses while a drawer holds the page.
  // Only the sheet that is open pauses it, and it always resumes when this sheet
  // closes or unmounts (for example after navigating away with it open).
  useEffect(() => {
    if (!lenis || !open) return;
    lenis.stop();
    return () => lenis.start();
  }, [open, lenis]);

  if (wide) {
    return (
      <Mode.Provider value="sheet">
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="right" className={cn("w-full gap-0 border-border bg-background p-0 sm:max-w-md", wideClassName)}>
            <div className="h-full overflow-y-auto" data-lenis-prevent>
              {children}
            </div>
          </SheetContent>
        </Sheet>
      </Mode.Provider>
    );
  }

  return (
    <Mode.Provider value="drawer">
      <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/25 supports-backdrop-filter:backdrop-blur-[3px]" />
          <Drawer.Content
            className={cn(
              "glass-strong fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-lg flex-col rounded-t-[1.75rem] border-b-0 text-foreground outline-none",
              tall ? "h-[94dvh]" : "max-h-[92dvh]",
              className,
            )}
          >
            <div aria-hidden className="mx-auto mt-2.5 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30" />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]" data-lenis-prevent>
              {children}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </Mode.Provider>
  );
}

export function AdaptiveSheetTitle(props: ComponentProps<"h2">) {
  return useContext(Mode) === "drawer" ? <Drawer.Title {...props} /> : <SheetTitle {...props} />;
}

export function AdaptiveSheetDescription(props: ComponentProps<"p">) {
  return useContext(Mode) === "drawer" ? <Drawer.Description {...props} /> : <SheetDescription {...props} />;
}
