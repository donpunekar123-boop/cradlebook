import { parentLabelFor } from "@/lib/allowlist";
import { cn } from "@/lib/utils";

/**
 * Quiet attribution for notes, milestones and photo captions: a muted "Mom" or
 * "Dad" in small type. No avatars, no stacks. Renders nothing if unknown.
 * Server-only: it reads the allowlist from the environment.
 */
export function ParentMark({ email, className }: { email: string | null | undefined; className?: string }) {
  const label = parentLabelFor(email);
  if (!label) return null;
  return <span className={cn("text-label text-muted-foreground", className)}>{label}</span>;
}
