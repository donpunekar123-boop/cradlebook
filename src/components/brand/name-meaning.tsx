import { BRAND, meaningParts } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The app's name, with its native-script form when one is configured (lib/brand.ts). */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5", className)}>
      <span className="font-serif italic">{BRAND.name}</span>
      <NativeName className="text-[0.72em] text-muted-foreground" />
    </span>
  );
}

/** The native-script name, or nothing. Direction follows the script itself. */
export function NativeName({ className, hidden }: { className?: string; hidden?: boolean }) {
  if (!BRAND.native) return null;
  return (
    <span lang={BRAND.nativeLang} dir="auto" aria-hidden={hidden || undefined} className={cn("font-native", className)}>
      {BRAND.native}
    </span>
  );
}

/** What the name means, when configured. Shown once per screen at most. */
export function NameMeaning({ className }: { className?: string }) {
  if (!BRAND.meaning) return null;
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      {meaningParts(BRAND.meaning).map((p, i) =>
        p.em ? (
          <span key={i} className="font-serif text-base italic text-foreground">
            {p.text}
          </span>
        ) : (
          p.text
        ),
      )}
    </p>
  );
}
