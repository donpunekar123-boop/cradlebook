import { cn } from "@/lib/utils";

/** A quiet empty state: one line, optionally one action. No illustration. */
export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("border-t border-hairline pt-6 text-sm text-muted-foreground", className)}>{children}</div>;
}
